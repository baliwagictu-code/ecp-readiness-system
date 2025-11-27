const documentsService = require("../services/documents.service");

exports.submitDocument = (req, res) => {
  documentsService.submitDocument(req, res);
};

exports.getTeacherDocuments = (req, res) => {
  documentsService.getTeacherDocuments(req, res);
};

exports.getAllDocuments = (req, res) => {
  documentsService.getAllDocuments(req, res);
};

exports.approveDocument = (req, res) => {
  documentsService.approveDocument(req, res);
};

exports.rejectDocument = (req, res) => {
  documentsService.rejectDocument(req, res);
};
