"use strict";
const { Model } = require("sequelize");

const CATEGORIES = [
  "Awards & Recognition",
  "Research Output / Action Research",
  "Innovation / Instructional Material Developed",
  "Coaching & Mentoring",
  "Demonstration Teaching (School/Division/Regional)",
  "Community Involvement / Leadership",
  "LAC Facilitation / Learning & Development Contributor",
  "Others (Specify)"
];

const LEVELS = ["School", "District", "Division", "Regional", "National", "International"];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

module.exports = (sequelize, DataTypes) => {
  class Achievement extends Model {
    static associate(models) {
      Achievement.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });

      // No additional associations needed for the simplified achievements module
    }
  }

  Achievement.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false
      },
      category: {
        type: DataTypes.ENUM(...CATEGORIES),
        allowNull: false
      },
      otherCategoryDetail: {
        type: DataTypes.STRING
      },
      year: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      roleContribution: {
        type: DataTypes.STRING
      },
      level: {
        type: DataTypes.ENUM(...LEVELS)
      },
      evidenceLink: {
        type: DataTypes.STRING,
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: "Pending"
      },
      reviewerComments: {
        type: DataTypes.TEXT
      }
    },
    {
      sequelize,
      modelName: "Achievement",
      tableName: "achievements",
      underscored: true
    }
  );

  return Achievement;
};

module.exports.CATEGORIES = CATEGORIES;
module.exports.LEVELS = LEVELS;
module.exports.STATUSES = STATUSES;
