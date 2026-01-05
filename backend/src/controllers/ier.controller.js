const service = require("../services/ier.service");

exports.createEntry = (req, res) => service.createEntry(req, res);
exports.listEntries = (req, res) => service.listEntries(req, res);
exports.getEntry = (req, res) => service.getEntry(req, res);
exports.deleteEntry = (req, res) => service.deleteEntry(req, res);
exports.setRemark = (req, res) => service.setRemark(req, res);
exports.getEntryForTeacher = (req, res) => service.getEntryForTeacher(req, res);
exports.getEntryForSelf = (req, res) => service.getEntryForSelf(req, res);
