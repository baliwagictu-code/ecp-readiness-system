const Joi = require("joi");
const { CATEGORIES, LEVELS, STATUSES } = require("../models/achievement");

const currentYear = new Date().getFullYear();

const baseSchema = Joi.object({
  title: Joi.string().trim().max(255).required(),
  category: Joi.string().valid(...CATEGORIES).required(),
  otherCategoryDetail: Joi.when("category", {
    is: "Others (Specify)",
    then: Joi.string().trim().max(255).required(),
    otherwise: Joi.string().allow(null, "").max(255)
  }),
  year: Joi.number().integer().min(1900).max(currentYear + 1).required(),
  roleContribution: Joi.string().allow(null, "").max(500),
  level: Joi.string().valid(...LEVELS).allow(null, ""),
  evidenceLink: Joi.string().trim().uri({ allowRelative: false }).required()
});

exports.createAchievementSchema = baseSchema;

exports.updateAchievementSchema = baseSchema;

exports.reviewSchema = Joi.object({
  status: Joi.string().valid("Approved", "Rejected", "Returned").required(),
  reviewer_comments: Joi.string().allow("", null)
});

exports.filterSchema = Joi.object({
  teacherId: Joi.number().integer().optional(),
  category: Joi.string().valid(...CATEGORIES).optional(),
  level: Joi.string().valid(...LEVELS).optional(),
  year: Joi.number().integer().optional(),
  status: Joi.string().optional()
});

exports.STATUSES = STATUSES;
exports.CATEGORIES = CATEGORIES;
exports.LEVELS = LEVELS;
