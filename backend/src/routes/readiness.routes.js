const express = require("express");
const router = express.Router();
<<<<<<< HEAD

const auth = require("../middleware/auth.middleware");
const readinessController = require("../controllers/readiness.controller");

router.get("/me", auth, readinessController.getOwnSummary);
router.get("/teacher/:teacherId", auth, readinessController.getTeacherSummary);
=======
const auth = require("../middleware/auth.middleware");
const { evaluateReadiness } = require("../services/readiness.service");

router.get("/", auth, async (req, res) => {
  try {
    const requester = req.user || {};
    const teacherId = requester.role === "teacher" ? requester.id : Number(req.query.teacherId || req.query.id);

    if (!teacherId) {
      return res.status(400).json({ message: "teacherId is required" });
    }

    const targetPositionCode = req.query.targetPositionCode || req.query.targetPosition || req.query.positionCode || null;
    const result = await evaluateReadiness({ teacherId, targetPositionCode });
    return res.json(result);
  } catch (error) {
    console.error("Readiness evaluation error:", error);
    return res.status(error.status || 500).json({
      message: error.message || "Failed to evaluate readiness"
    });
  }
});
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd

module.exports = router;
