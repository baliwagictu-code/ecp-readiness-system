const Joi = require("joi");
const { TRAINING_TYPES, LEVELS, MODALITIES } = require("../models/teachertraining");

const baseSchema = {
  title: Joi.string().max(255).required(),
  provider: Joi.string().max(255).required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().min(Joi.ref("startDate")).required(),
  hours: Joi.number().integer().min(1).required(),
  trainingType: Joi.string().valid(...TRAINING_TYPES).allow(null, ""),
  level: Joi.string().valid(...LEVELS).allow(null, ""),
  modality: Joi.string().valid(...MODALITIES).allow(null, ""),
  evidenceLink: Joi.string().uri().required()
};

const createTrainingSchema = Joi.object(baseSchema);

const updateTrainingSchema = Joi.object(baseSchema).min(1);

const reviewTrainingSchema = Joi.object({
  status: Joi.string().valid("Approved", "Rejected", "Returned").required(),
  reviewerComments: Joi.string().allow(null, "")
});

module.exports = {
  createTrainingSchema,
  updateTrainingSchema,
  reviewTrainingSchema
};
