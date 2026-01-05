const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const controller = require("../controllers/ier.controller");

router.use(auth);

router.get("/me", role("teacher"), controller.getEntryForSelf);
router.get("/teacher/:teacherId", role("admin", "assessor"), controller.getEntryForTeacher);
router.post("/", role("admin"), controller.createEntry);
router.get("/", role("admin", "assessor"), controller.listEntries);
router.get("/:id", role("admin", "assessor"), controller.getEntry);
router.patch("/:id/remark", role("admin", "assessor"), controller.setRemark);
router.delete("/:id", role("admin"), controller.deleteEntry);

module.exports = router;
