const express = require("express");
const router = express.Router();
const { DocumentType } = require("../models");

router.get("/document-types", async (req, res) => {
  try {
    const rows = await DocumentType.findAll();
    return res.json(rows);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;
