const Joi = require("joi");

const ratingSchema = Joi.number()
  .min(1)
  .max(5)
  .precision(2)
  .required();

const urlSchema = Joi.string().uri({ scheme: [/https?/] }).required();

const createIPCRFSchema = Joi.object({
  year: Joi.number().integer().min(2000).max(2100).required(),
  rating: ratingSchema,
  evidenceLink: urlSchema,
  notes: Joi.string().allow(null, "")
});

const updateIPCRFSchema = Joi.object({
  rating: ratingSchema,
  evidenceLink: urlSchema,
  notes: Joi.string().allow(null, "")
});

const rejectIPCRFSchema = Joi.object({
  admin_notes: Joi.string().required()
});

module.exports = {
  createIPCRFSchema,
  updateIPCRFSchema,
  rejectIPCRFSchema
};
