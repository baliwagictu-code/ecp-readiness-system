const db = require("../db");

/* ============================================
   ADMIN → ASSIGN ASSESSOR TO TEACHER
============================================ */
exports.assignAssessor = async (req, res) => {
  try {
    const { teacher_id, assessor_id, position_applied, type } = req.body;

    if (!teacher_id || !assessor_id || !position_applied || !type)
      return res.status(400).json({ message: "Missing fields" });

    const result = await db.query(
      `INSERT INTO assessor_assignments 
       (teacher_id, assessor_id, position_applied, type)
       VALUES ($1,$2,$3,$4)
       RETURNING *`,
      [teacher_id, assessor_id, position_applied, type]
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error("assignAssessor:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   ASSESSOR → GET ALL THEIR ASSIGNED TEACHERS
============================================ */
exports.getAssignmentsForAssessor = async (req, res) => {
  try {
    const { assessorId } = req.params;

    const result = await db.query(
      `SELECT aa.*, u.email AS teacher_email
       FROM assessor_assignments aa
       LEFT JOIN "Users" u ON u.id = aa.teacher_id
       WHERE aa.assessor_id = $1
       ORDER BY aa.created_at DESC`,
      [assessorId]
    );

    res.json(result.rows);

  } catch (err) {
    console.error("getAssignmentsForAssessor:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   LOAD A SPECIFIC ASSIGNMENT
============================================ */
exports.getAssignmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `SELECT aa.*, u.email AS teacher_email
       FROM assessor_assignments aa
       LEFT JOIN "Users" u ON u.id = aa.teacher_id
       WHERE aa.id = $1`,
      [id]
    );

    if (!result.rows.length)
      return res.status(404).json({ message: "Assignment not found" });

    res.json(result.rows[0]);

  } catch (err) {
    console.error("getAssignmentById:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   SAVE DRAFT OBSERVATION
============================================ */
exports.saveObservationDraft = async (req, res) => {
  try {
    const { id } = req.params;
    const { scores, comments } = req.body;

    const a = await db.query("SELECT * FROM assessor_assignments WHERE id = $1", [id]);

    if (!a.rows.length)
      return res.status(404).json({ message: "Assignment not found" });

    const assign = a.rows[0];

    const obsRes = await db.query(
      `INSERT INTO observations 
       (assignment_id, assessor_id, teacher_id, type, position_applied, comments, status)
       VALUES ($1,$2,$3,$4,$5,$6,'draft')
       RETURNING *`,
      [
        id,
        assign.assessor_id,
        assign.teacher_id,
        assign.type,
        assign.position_applied,
        comments || null
      ]
    );

    const observation = obsRes.rows[0];

    // Insert scores
    if (scores?.length) {
      for (const s of scores) {
        await db.query(
          `INSERT INTO observation_scores 
           (observation_id, indicator_key, indicator_label, score)
           VALUES ($1,$2,$3,$4)`,
          [observation.id, s.indicator_key, s.indicator_label, s.score]
        );
      }
    }

    res.json({ message: "Draft saved", observation });

  } catch (err) {
    console.error("saveObservationDraft:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   SUBMIT FINAL OBSERVATION
============================================ */
exports.submitObservation = async (req, res) => {
  try {
    const { id } = req.params;
    const { scores, comments } = req.body;

    const a = await db.query("SELECT * FROM assessor_assignments WHERE id = $1", [id]);

    if (!a.rows.length)
      return res.status(404).json({ message: "Assignment not found" });

    const assign = a.rows[0];

    // Create final observation
    const obsRes = await db.query(
      `INSERT INTO observations 
       (assignment_id, assessor_id, teacher_id, type, position_applied, comments, status)
       VALUES ($1,$2,$3,$4,$5,$6,'submitted')
       RETURNING *`,
      [
        id,
        assign.assessor_id,
        assign.teacher_id,
        assign.type,
        assign.position_applied,
        comments || null
      ]
    );

    const observation = obsRes.rows[0];

    // Insert scores + compute final score
    let total = 0;
    let count = 0;

    for (const s of scores) {
      await db.query(
        `INSERT INTO observation_scores 
         (observation_id, indicator_key, indicator_label, score)
         VALUES ($1,$2,$3,$4)`,
        [observation.id, s.indicator_key, s.indicator_label, s.score]
      );

      total += Number(s.score);
      count++;
    }

    const finalScore = count ? total / count : null;

    await db.query(
      `UPDATE observations SET final_score=$1 WHERE id=$2`,
      [finalScore, observation.id]
    );

    await db.query(
      `UPDATE assessor_assignments SET status='completed' WHERE id=$1`,
      [id]
    );

    res.json({ message: "Submitted", finalScore });

  } catch (err) {
    console.error("submitObservation:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   ADMIN → GET ALL OBSERVATIONS
============================================ */
exports.getAllObservations = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT o.*, 
             t.email AS teacher_email,
             a.email AS assessor_email
      FROM observations o
      LEFT JOIN "Users" t ON t.id = o.teacher_id
      LEFT JOIN "Users" a ON a.id = o.assessor_id
      ORDER BY o.created_at DESC
    `);

    res.json(result.rows);

  } catch (err) {
    console.error("getAllObservations:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   ADMIN → APPROVE OBSERVATION
============================================ */
exports.approveObservation = async (req, res) => {
  try {
    const { id } = req.params;

    const r = await db.query(
      `UPDATE observations SET status='approved'
       WHERE id=$1 RETURNING *`,
      [id]
    );

    if (!r.rows.length)
      return res.status(404).json({ message: "Not found" });

    res.json({ message: "Observation approved", record: r.rows[0] });

  } catch (err) {
    console.error("approveObservation:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   ADMIN → REJECT OBSERVATION
============================================ */
exports.rejectObservation = async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_notes } = req.body;

    const r = await db.query(
      `UPDATE observations 
       SET status='rejected', admin_notes=$2
       WHERE id=$1 RETURNING *`,
      [id, admin_notes || null]
    );

    if (!r.rows.length)
      return res.status(404).json({ message: "Not found" });

    res.json({ message: "Observation rejected", record: r.rows[0] });

  } catch (err) {
    console.error("rejectObservation:", err);
    res.status(500).json({ message: "Server error" });
  }
};


/* ============================================
   TEACHER VIEW → SEE ALL THEIR OBSERVATIONS
============================================ */
exports.getObservationsForTeacher = async (req, res) => {
  try {
    const { teacherId } = req.params;

    const result = await db.query(`
      SELECT o.*, a.email AS assessor_email
      FROM observations o
      LEFT JOIN "Users" a ON a.id = o.assessor_id
      WHERE o.teacher_id = $1
      ORDER BY o.created_at DESC
    `, [teacherId]);

    res.json(result.rows);

  } catch (err) {
    console.error("getObservationsForTeacher:", err);
    res.status(500).json({ message: "Server error" });
  }
};
