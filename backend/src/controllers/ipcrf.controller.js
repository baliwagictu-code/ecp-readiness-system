const db = require("../db");

exports.uploadIPCRF = async (req, res) => {
  try {
    const teacher_id = req.query.teacher_id;
    const { year, rating, notes } = req.body;

    if (!teacher_id) {
      return res.status(400).json({ message: "Missing teacher_id" });
    }
    if (!year) {
      return res.status(400).json({ message: "Year is required." });
    }
    if (!req.file) {
      return res.status(400).json({ message: "File upload failed." });
    }

    const existing = await db.query(
      `
        SELECT id, status
        FROM ipcrf
        WHERE teacher_id = $1 AND year = $2
        ORDER BY created_at DESC
        LIMIT 1;
      `,
      [teacher_id, year]
    );

    if (existing.rows.length) {
      const current = existing.rows[0];

      if (current.status === "rejected") {
        return res.status(409).json({
          message: "An IPCRF for this school year was rejected. Please edit that record to resubmit.",
          recordId: current.id
        });
      }

      return res.status(409).json({
        message: "You already submitted an IPCRF for this school year."
      });
    }

    const filePath = req.file.path;
    const status = "pending";

    const query = `
      INSERT INTO ipcrf (teacher_id, year, rating, notes, file_path, status, admin_notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
    `;

    const values = [teacher_id, year, rating, notes, filePath, status, null];
    const result = await db.query(query, values);

    res.status(201).json({ message: "IPCRF uploaded", record: result.rows[0] });

  } catch (err) {
    console.error("Upload IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getTeacherIPCRF = async (req, res) => {
  try {
    const { teacherId } = req.params;

    const result = await db.query(
      "SELECT * FROM ipcrf WHERE teacher_id = $1 ORDER BY year DESC",
      [teacherId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Fetch IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAllIPCRFRecords = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT ipcrf.*, users.email 
      FROM ipcrf
      JOIN "Users" users ON users.id = ipcrf.teacher_id
      ORDER BY year DESC;
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Fetch All IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.approveIPCRF = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.query(
      `
      UPDATE ipcrf
      SET status = 'approved', admin_notes = NULL
      WHERE id = $1
      RETURNING *;
      `,
      [id]
    );

    if (!result.rows.length)
      return res.status(404).json({ message: "Not found" });

    res.json({ message: "IPCRF approved", record: result.rows[0] });

  } catch (err) {
    console.error("Approve IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.rejectIPCRF = async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_notes } = req.body;

    if (!admin_notes)
      return res.status(400).json({ message: "Admin notes required." });

    const result = await db.query(
      `
      UPDATE ipcrf
      SET status = 'rejected', admin_notes = $2
      WHERE id = $1
      RETURNING *;
      `,
      [id, admin_notes]
    );

    if (!result.rows.length)
      return res.status(404).json({ message: "Not found" });

    res.json({ message: "IPCRF rejected", record: result.rows[0] });

  } catch (err) {
    console.error("Reject IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.resubmitIPCRF = async (req, res) => {
  try {
    const { id } = req.params;
    const teacher_id = req.query.teacher_id;
    const { rating, notes } = req.body;

    if (!teacher_id) {
      return res.status(400).json({ message: "Missing teacher_id" });
    }

    const existing = await db.query(
      `
        SELECT id, teacher_id, status
        FROM ipcrf
        WHERE id = $1;
      `,
      [id]
    );

    if (!existing.rows.length) {
      return res.status(404).json({ message: "Record not found." });
    }

    const record = existing.rows[0];

    if (String(record.teacher_id) !== String(teacher_id)) {
      return res.status(403).json({ message: "Not allowed to modify this record." });
    }

    if (record.status !== "rejected") {
      return res.status(409).json({ message: "Only rejected IPCRF records can be resubmitted." });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Please upload a new IPCRF file." });
    }

    const filePath = req.file.path;

    const result = await db.query(
      `
        UPDATE ipcrf
        SET rating = $1,
            notes = $2,
            file_path = $3,
            status = 'pending',
            admin_notes = NULL
        WHERE id = $4
        RETURNING *;
      `,
      [rating, notes, filePath, id]
    );

    res.json({ message: "IPCRF resubmitted", record: result.rows[0] });
  } catch (err) {
    console.error("Resubmit IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
