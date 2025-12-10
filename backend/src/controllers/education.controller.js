const service = require("../services/education.service");

exports.listTeacherEducation = (req, res) => service.listTeacherEducation(req, res);
exports.createEducation = (req, res) => service.createEducation(req, res);
exports.updateEducation = (req, res) => service.updateEducation(req, res);
exports.deleteEducation = (req, res) => service.deleteEducation(req, res);

exports.adminListEducation = (req, res) => service.adminListEducation(req, res);
exports.adminReviewEducation = (req, res) => service.adminReviewEducation(req, res);
