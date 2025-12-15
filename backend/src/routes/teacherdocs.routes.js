const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const controller = require("../controllers/teacherdocs.controller");
const requireAdmin = require("../middleware/admin.middleware");

// Teacher routes
router.post("/teacher/document/:docType", auth, controller.submitDocument);
router.get("/teacher/documents", auth, controller.getTeacherDocuments);
router.delete("/teacher/document/:id", auth, controller.deleteTeacherDocument);

// Admin routes
router.get("/admin/documents", auth, requireAdmin, controller.getAllDocuments);
router.put("/admin/documents/:id/approve", auth, requireAdmin, controller.approveDocument);
router.put("/admin/documents/:id/reject", auth, requireAdmin, controller.rejectDocument);

module.exports = router;
