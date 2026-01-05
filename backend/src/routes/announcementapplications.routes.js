const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const controller = require("../controllers/announcementapplications.controller");

router.use(auth);

router.post("/announcements/:id/apply", role("teacher"), controller.applyToAnnouncement);
router.get("/applications/my", role("teacher"), controller.listTeacherApplications);
router.get("/applications", role("admin", "assessor"), controller.listApplications);
router.get("/announcements/:id/applications", role("admin", "assessor"), controller.getApplicationsForAnnouncement);
router.patch("/applications/:id/status", role("admin", "assessor"), controller.updateApplicationStatus);

module.exports = router;
