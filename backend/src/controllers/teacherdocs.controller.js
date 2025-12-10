const service = require("../services/teacherdocs.service");

exports.submitDocument = (req, res) => service.submitDocument(req, res);
exports.getTeacherDocuments = (req, res) => service.getTeacherDocuments(req, res);
exports.deleteTeacherDocument = (req, res) => service.deleteTeacherDocument(req, res);

exports.getAllDocuments = (req, res) => service.getAllDocuments(req, res);
exports.approveDocument = (req, res) => service.approveDocument(req, res);
exports.rejectDocument = (req, res) => service.rejectDocument(req, res);
