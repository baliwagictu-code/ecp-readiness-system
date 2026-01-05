const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const controller = require("../controllers/positions.controller");

router.use(auth);

router.get("/positions", role("admin", "assessor", "teacher"), controller.list);

module.exports = router;
