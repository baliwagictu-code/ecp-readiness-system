const Joi = require("joi");

module.exports = function validate(schema) {
  return async (req, res, next) => {
    try {
      const isJoi = Joi.isSchema(schema);
      const data = isJoi ? await schema.validateAsync(req.body, { abortEarly: false, stripUnknown: true }) : schema(req.body);
      if (isJoi) {
        req.body = data;
      }
      next();
    } catch (err) {
      if (err.details) {
        return res.status(400).json({
          message: "Validation failed",
          errors: err.details.map((detail) => detail.message)
        });
      }

      res.status(400).json({ message: err.message || "Validation failed" });
    }
  };
};
