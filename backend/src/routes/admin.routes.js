const express = require("express");
const router = express.Router();
const db = require("../db");

// GET ALL TEACHERS
router.get("/teachers", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email 
       FROM "Users"
       WHERE "roleId" = 'teacher'`
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Error loading teachers:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET ALL ASSESSORS
router.get("/assessors", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email 
       FROM "Users"
       WHERE "roleId" = 'assessor'`
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Error loading assessors:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
