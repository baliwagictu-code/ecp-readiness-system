const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const requireAdmin = require("../middleware/admin.middleware");
const controller = require("../controllers/documenttypes.controller");

router.get("/document-types", controller.list);

router.post("/document-types", auth, requireAdmin, controller.create);

router.put("/document-types/:docType", auth, requireAdmin, controller.update);

module.exports = router;
