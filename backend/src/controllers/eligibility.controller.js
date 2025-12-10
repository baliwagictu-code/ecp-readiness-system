const service = require("../services/eligibility.service");

exports.listTeacherEligibility = (req, res) => service.listTeacherEligibility(req, res);
exports.createEligibility = (req, res) => service.createEligibility(req, res);
exports.updateEligibility = (req, res) => service.updateEligibility(req, res);
exports.deleteEligibility = (req, res) => service.deleteEligibility(req, res);

exports.adminListEligibility = (req, res) => service.adminListEligibility(req, res);
exports.adminReviewEligibility = (req, res) => service.adminReviewEligibility(req, res);
