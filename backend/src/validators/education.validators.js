const Joi = require("joi");
const { LEVELS, STATUSES } = require("../models/teachereducation");

const STATUS_OPTIONS = STATUSES;

const baseFields = {
  level: Joi.string().valid(...LEVELS).required(),
  degreeTitle: Joi.string().max(255).required(),
  majorSpecialization: Joi.string().allow(null, ""),
  school: Joi.string().max(255).required(),
  isCompleted: Joi.boolean().required(),
  yearGraduated: Joi.when("isCompleted", {
    is: true,
    then: Joi.alternatives()
      .try(Joi.number().integer().min(1900).max(2100), Joi.string().pattern(/^\d{4}$/))
      .required(),
    otherwise: Joi.alternatives()
      .try(Joi.number().integer().min(0), Joi.string().allow(null, ""))
      .allow(null)
  }),
  unitsEarned: Joi.when("isCompleted", {
    is: false,
    then: Joi.number().integer().min(0).required(),
    otherwise: Joi.number().integer().min(0).allow(null)
  }),
  lastTermAttended: Joi.string().allow(null, ""),
  evidenceLink: Joi.string().uri().required()
};

const createEducationSchema = Joi.object(baseFields);

const updateEducationSchema = Joi.object({
  ...baseFields
}).min(1);

const reviewEducationSchema = Joi.object({
  status: Joi.string().valid("Approved", "Rejected", "Returned").required(),
  reviewerComments: Joi.string().allow(null, "")
});

module.exports = {
  createEducationSchema,
  updateEducationSchema,
  reviewEducationSchema,
  LEVELS,
  STATUS_OPTIONS
};
