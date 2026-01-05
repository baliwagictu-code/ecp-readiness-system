const { Position } = require("../models");

exports.list = async ({ includeInactive = false } = {}) => {
  const where = includeInactive ? {} : { isActive: true };

  return Position.findAll({
    where,
    order: [
      ["displayOrder", "ASC"],
      ["title", "ASC"]
    ]
  });
};
