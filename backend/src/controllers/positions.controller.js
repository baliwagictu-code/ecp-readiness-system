const positionService = require("../services/positions.service");

exports.list = async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === "true";
    const positions = await positionService.list({ includeInactive });
    return res.json(positions);
  } catch (error) {
    console.error("positions list error:", error);
    return res.status(500).json({ message: "Failed to load positions" });
  }
};
