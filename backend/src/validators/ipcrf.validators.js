const Joi = require("joi");

const ratingSchema = Joi.number()
  .min(1)
  .max(5)
  .precision(2)
  .required();

const urlSchema = Joi.string().uri({ scheme: [/https?/] }).required();
const metricCountSchema = Joi.number().integer().min(0).allow(null);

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

const updateIPCRFMetricsSchema = Joi.object({
  coiVsProficient: metricCountSchema.optional(),
  coiVsHighlyProficient: metricCountSchema.optional(),
  coiVsDistinguished: metricCountSchema.optional(),
  ncoiVsProficient: metricCountSchema.optional(),
  ncoiVsHighlyProficient: metricCountSchema.optional(),
  ncoiVsDistinguished: metricCountSchema.optional(),
  coiOutstandingProficient: metricCountSchema.optional(),
  coiOutstandingHighlyProficient: metricCountSchema.optional(),
  coiOutstandingDistinguished: metricCountSchema.optional(),
  ncoiOutstandingProficient: metricCountSchema.optional(),
  ncoiOutstandingHighlyProficient: metricCountSchema.optional(),
  ncoiOutstandingDistinguished: metricCountSchema.optional()
}).min(1);

module.exports = {
  createIPCRFSchema,
  updateIPCRFSchema,
  rejectIPCRFSchema,
  updateIPCRFMetricsSchema
};
