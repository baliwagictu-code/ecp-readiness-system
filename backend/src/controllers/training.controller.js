const service = require("../services/training.service");

exports.listTeacherTrainings = (req, res) => service.listTeacherTrainings(req, res);
exports.createTraining = (req, res) => service.createTraining(req, res);
exports.updateTraining = (req, res) => service.updateTraining(req, res);
exports.deleteTraining = (req, res) => service.deleteTraining(req, res);

exports.adminListTrainings = (req, res) => service.adminListTrainings(req, res);
exports.adminReviewTraining = (req, res) => service.adminReviewTraining(req, res);
