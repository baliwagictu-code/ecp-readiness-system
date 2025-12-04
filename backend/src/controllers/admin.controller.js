const db = require("../db");

// Get all teachers
exports.getTeachers = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email, roleId 
       FROM "Users"
       WHERE roleId = 'teacher'
       ORDER BY email ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error("getTeachers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all assessors
exports.getAssessors = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email, roleId 
       FROM "Users"
       WHERE roleId = 'assessor'
       ORDER BY email ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error("getAssessors error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
