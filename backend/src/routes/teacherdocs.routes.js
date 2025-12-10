const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const controller = require("../controllers/teacherdocs.controller");

// Teacher routes
router.post("/teacher/document/:docType", auth, controller.submitDocument);
router.get("/teacher/documents", auth, controller.getTeacherDocuments);
router.delete("/teacher/document/:id", auth, controller.deleteTeacherDocument);

// Admin routes
router.get("/admin/documents", auth, controller.getAllDocuments);
router.put("/admin/documents/:id/approve", auth, controller.approveDocument);
router.put("/admin/documents/:id/reject", auth, controller.rejectDocument);

module.exports = router;
