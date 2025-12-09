const Joi = require("joi");
const { DOCUMENT_TYPES, EXPERIENCE_TYPES } = require("../models/teacherexperience");

const baseFields = {
  documentType: Joi.string().valid(...DOCUMENT_TYPES).required(),
  employerName: Joi.string().max(255).required(),
  positionTitle: Joi.string().max(255).required(),
  experienceType: Joi.string().valid(...EXPERIENCE_TYPES).required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.when("isCurrent", {
    is: true,
    then: Joi.any().strip(),
    otherwise: Joi.date().iso().min(Joi.ref("startDate")).required()
  }),
  isCurrent: Joi.boolean().default(false),
  evidenceLink: Joi.string().uri().required()
};

const createExperienceSchema = Joi.object(baseFields);

const updateExperienceSchema = Joi.object({
  ...baseFields
}).min(1);

const reviewExperienceSchema = Joi.object({
  status: Joi.string().valid("Approved", "Rejected", "Returned").required(),
  reviewerComments: Joi.string().allow(null, "")
});

module.exports = {
  createExperienceSchema,
  updateExperienceSchema,
  reviewExperienceSchema
};
