const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const controller = require("../controllers/announcements.controller");

router.use(auth);

router.get("/announcements", controller.listAnnouncements);
router.get("/announcements/:id", controller.getAnnouncement);
router.post("/announcements", role("admin"), controller.createAnnouncement);
router.patch("/announcements/:id", role("admin"), controller.updateAnnouncement);
router.post("/announcements/:id/archive", role("admin"), controller.archiveAnnouncement);
router.post("/announcements/:id/reopen", role("admin"), controller.reopenAnnouncement);
router.post("/announcements/:id/close", role("admin"), controller.closeAnnouncement);

module.exports = router;
