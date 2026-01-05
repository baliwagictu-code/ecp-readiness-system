const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const controller = require("../controllers/documentactionlogs.controller");

router.post("/", auth, controller.createLog);
router.get("/me", auth, controller.listLogsForSelf);
router.get("/teacher/:teacherId", auth, controller.listLogsForTeacher);

module.exports = router;
