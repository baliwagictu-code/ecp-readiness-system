const db = require("../db");

exports.uploadIPCRF = async (req, res) => {
  try {
    const { teacher_id, year, rating, notes } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "File upload failed." });
    }

    const filePath = req.file.path;

    const query = `
      INSERT INTO ipcrf (teacher_id, year, rating, notes, file_path)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;

    const values = [teacher_id, year, rating, notes, filePath];
    const result = await db.query(query, values);

    res.status(201).json({
      message: "IPCRF uploaded successfully",
      record: result.rows[0],
    });

  } catch (err) {
    console.error("Upload error:", err);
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
    console.error("Fetch error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
