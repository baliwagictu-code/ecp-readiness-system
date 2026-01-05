const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const readinessController = require("../controllers/readiness.controller");

router.get("/me", auth, readinessController.getOwnSummary);
router.get("/teacher/:teacherId", auth, readinessController.getTeacherSummary);

module.exports = router;
