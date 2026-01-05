const readinessService = require("../services/readiness.service");

function forbid(res) {
  res.status(403).json({ message: "Forbidden" });
}

exports.getOwnSummary = async (req, res) => {
  try {
    if (!req.user?.id) {
      return forbid(res);
    }

    const summary = await readinessService.computeTeacherReadiness(req.user.id);
    res.json(summary);
  } catch (error) {
    console.error("readiness summary error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to load readiness summary" });
  }
};

exports.getTeacherSummary = async (req, res) => {
  try {
    const { teacherId } = req.params;
    const numericId = Number(teacherId);

    if (!teacherId || Number.isNaN(numericId)) {
      return res.status(400).json({ message: "Invalid teacher identifier" });
    }

    const user = req.user;
    const isSelf = user?.role === "teacher" && Number(user.id) === numericId;
    const isPrivileged = ["admin", "assessor"].includes(user?.role);

    if (!isSelf && !isPrivileged) {
      return forbid(res);
    }

    const summary = await readinessService.computeTeacherReadiness(numericId);
    res.json(summary);
  } catch (error) {
    console.error("teacher readiness summary error:", error);
    res.status(error.status || 500).json({ message: error.message || "Failed to load readiness summary" });
  }
};
