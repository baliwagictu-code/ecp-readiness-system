const service = require("../services/experience.service");

exports.listTeacherExperiences = (req, res) => service.listTeacherExperiences(req, res);
exports.createExperience = (req, res) => service.createExperience(req, res);
exports.updateExperience = (req, res) => service.updateExperience(req, res);
exports.deleteExperience = (req, res) => service.deleteExperience(req, res);

exports.adminListExperiences = (req, res) => service.adminListExperiences(req, res);
exports.adminReviewExperience = (req, res) => service.adminReviewExperience(req, res);
