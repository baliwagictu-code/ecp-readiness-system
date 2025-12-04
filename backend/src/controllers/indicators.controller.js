exports.getIndicatorsByPositionAndType = async (req, res) => {
  try {
    let { position, type } = req.query;

    if (!position || !type) {
      return res.status(400).json({ message: "Missing position or type" });
    }

    // Normalize input
    position = position.trim();

    // Allowed canonical PPST levels
    const validPositions = [
      "Teacher I",
      "Teacher II",
      "Teacher III",
      "Master Teacher I",
      "Master Teacher II",
      "Master Teacher III",
      "Master Teacher IV"
    ];

    // Fix incorrect MT levels (e.g., MT V → MT IV)
    const mtMatch = position.match(/Master Teacher\s+(\d+)/i);
    if (mtMatch) {
      const level = parseInt(mtMatch[1]);
      if (level > 4) {
        position = "Master Teacher IV"; // clamp to maximum
      } else {
        position = `Master Teacher ${level}`;
      }
    }

    // Validate final position
    if (!validPositions.includes(position)) {
      return res.status(404).json({
        message: `Invalid position '${position}'. Allowed: ${validPositions.join(", ")}`
      });
    }

    const result = await db.query(
      `SELECT * FROM indicators
       WHERE LOWER(position) = LOWER($1)
       AND LOWER(type) = LOWER($2)
       ORDER BY indicator_code ASC`,
      [position, type]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: "No indicators found for this position and type" });
    }

    res.json(result.rows);

  } catch (err) {
    console.error("getIndicatorsByPositionAndType error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
