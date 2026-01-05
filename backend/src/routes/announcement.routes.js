const express = require("express");
const multer = require("multer");
const authMiddleware = require("../middleware/auth.middleware");
const adminMiddleware = require("../middleware/admin.middleware");
const roleMiddleware = require("../middleware/role.middleware");
const controller = require("../controllers/announcement.controller");

const router = express.Router();
const upload = multer();

router.get("/", authMiddleware, adminMiddleware, controller.listForAdmin);
router.post("/", authMiddleware, adminMiddleware, upload.single("attachment"), controller.create);
router.put("/:id", authMiddleware, adminMiddleware, upload.single("attachment"), controller.update);
router.post("/:id/archive", authMiddleware, adminMiddleware, controller.archive);

router.get("/teacher/list", authMiddleware, roleMiddleware("teacher"), controller.listForTeacher);
router.post("/:id/apply", authMiddleware, roleMiddleware("teacher"), controller.apply);

router.get("/applications", authMiddleware, adminMiddleware, controller.listApplications);
router.get("/:id/applications", authMiddleware, adminMiddleware, controller.listApplications);
router.post("/applications/:id/decision", authMiddleware, adminMiddleware, controller.markApplication);

module.exports = router;
