const db = require("../db");
const documentActionLogService = require("../services/documentactionlogs.service");

function normalizeRating(value) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) {
    return null;
  }

  return Math.round(numeric * 100) / 100;
}

function resolveTeacherId(req, fallbackId) {
  if (req.user?.role === "teacher") {
    return req.user.id;
  }

  return fallbackId;
}

async function logIPCRFAction({ teacherId, actor, action, details }) {
  if (!actor?.id || !teacherId) return;

  try {
    await documentActionLogService.createLog({
      teacherId,
      actorId: actor.id,
      actorRole: actor.role,
      section: "ipcrf",
      action,
      details
    });
  } catch (err) {
    console.error("IPCRF log error:", err);
  }
}

exports.uploadIPCRF = async (req, res) => {
  try {
    const teacher_id = resolveTeacherId(req, req.query.teacher_id);
    const { year, rating, notes, evidenceLink } = req.body;

    if (!teacher_id) {
      return res.status(400).json({ message: "Missing teacher_id" });
    }
    if (!year) {
      return res.status(400).json({ message: "Year is required." });
    }
    if (req.user?.role === "teacher" && String(teacher_id) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const trimmedLink = typeof evidenceLink === "string" ? evidenceLink.trim() : "";
    if (!trimmedLink) {
      return res.status(400).json({ message: "Evidence link is required." });
    }

    const normalizedRating = normalizeRating(rating);
    if (normalizedRating === null) {
      return res.status(400).json({ message: "Invalid rating value." });
    }

    const teacherIdValue = Number(teacher_id);
    if (Number.isNaN(teacherIdValue)) {
      return res.status(400).json({ message: "Invalid teacher identifier." });
    }

    const existing = await db.query(
      `
        SELECT id, status
        FROM ipcrf
        WHERE teacher_id = $1 AND year = $2
        ORDER BY created_at DESC
        LIMIT 1;
      `,
      [teacherIdValue, year]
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

    const filePath = trimmedLink;
    const status = "pending";

    const query = `
      INSERT INTO ipcrf (teacher_id, year, rating, notes, file_path, status, admin_notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
    `;

    const values = [teacherIdValue, year, normalizedRating, notes || null, filePath, status, null];
    const result = await db.query(query, values);
    const record = result.rows[0];

    await logIPCRFAction({
      teacherId: record.teacher_id,
      actor: req.user,
      action: "submitted",
      details: `Uploaded IPCRF for SY ${record.year}`
    });

    res.status(201).json({ message: "IPCRF uploaded", record });

  } catch (err) {
    console.error("Upload IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getTeacherIPCRF = async (req, res) => {
  try {
    const { teacherId } = req.params;

    if (req.user?.role === "teacher" && String(teacherId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const teacherIdValue = Number(teacherId);
    if (Number.isNaN(teacherIdValue)) {
      return res.status(400).json({ message: "Invalid teacher identifier." });
    }

    const result = await db.query(
      "SELECT * FROM ipcrf WHERE teacher_id = $1 ORDER BY year DESC",
      [teacherIdValue]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Fetch IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAllIPCRFRecords = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({ message: "Forbidden" });
    }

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
    if (!["admin", "assessor"].includes(req.user?.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }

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

    const record = result.rows[0];

    await logIPCRFAction({
      teacherId: record.teacher_id,
      actor: req.user,
      action: "approved",
      details: `Approved IPCRF for SY ${record.year}`
    });

    res.json({ message: "IPCRF approved", record });

  } catch (err) {
    console.error("Approve IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.rejectIPCRF = async (req, res) => {
  try {
    if (!["admin", "assessor"].includes(req.user?.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }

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

    const record = result.rows[0];

    await logIPCRFAction({
      teacherId: record.teacher_id,
      actor: req.user,
      action: "rejected",
      details: admin_notes ? `Rejected IPCRF for SY ${record.year}. Notes: ${admin_notes}` : `Rejected IPCRF for SY ${record.year}`
    });

    res.json({ message: "IPCRF rejected", record });

  } catch (err) {
    console.error("Reject IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.resubmitIPCRF = async (req, res) => {
  try {
    const { id } = req.params;
    const teacher_id = resolveTeacherId(req, req.query.teacher_id);
    const { rating, notes, evidenceLink } = req.body;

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

    if (req.user?.role === "teacher" && String(teacher_id) !== String(req.user.id)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const trimmedLink = typeof evidenceLink === "string" ? evidenceLink.trim() : "";
    if (!trimmedLink) {
      return res.status(400).json({ message: "Evidence link is required." });
    }

    const normalizedRating = normalizeRating(rating);
    if (normalizedRating === null) {
      return res.status(400).json({ message: "Invalid rating value." });
    }

    const teacherIdValue = Number(teacher_id);
    if (Number.isNaN(teacherIdValue)) {
      return res.status(400).json({ message: "Invalid teacher identifier." });
    }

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
      [normalizedRating, notes || null, trimmedLink, id]
    );

    const updatedRecord = result.rows[0];

    await logIPCRFAction({
      teacherId: updatedRecord.teacher_id,
      actor: req.user,
      action: "resubmitted",
      details: `Resubmitted IPCRF for SY ${updatedRecord.year}`
    });

    res.json({ message: "IPCRF resubmitted", record: updatedRecord });
  } catch (err) {
    console.error("Resubmit IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteIPCRF = async (req, res) => {
  try {
    if (req.user?.role !== "teacher") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { id } = req.params;

    const result = await db.query(
      `
        SELECT id, teacher_id, status, year
        FROM ipcrf
        WHERE id = $1;
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "Record not found." });
    }

    const record = result.rows[0];

    if (String(record.teacher_id) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not allowed to delete this record." });
    }

    if (record.status !== "rejected") {
      return res.status(409).json({ message: "Only rejected IPCRF records can be deleted." });
    }

    await db.query("DELETE FROM ipcrf WHERE id = $1", [id]);

    await logIPCRFAction({
      teacherId: record.teacher_id,
      actor: req.user,
      action: "deleted",
      details: `Deleted rejected IPCRF for SY ${record.year}`
    });

    res.json({ message: "IPCRF deleted" });
  } catch (err) {
    console.error("Delete IPCRF Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
