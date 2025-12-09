"use strict";
const { Model } = require("sequelize");

const TYPES = ["LET", "PBET", "RA 1080"];
const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

module.exports = (sequelize, DataTypes) => {
  class TeacherEligibility extends Model {
    static associate(models) {
      TeacherEligibility.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });
    }
  }

  TeacherEligibility.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      eligibilityType: {
        type: DataTypes.ENUM(...TYPES),
        allowNull: false
      },
      prcLicenseNumber: {
        type: DataTypes.STRING
      },
      examinationDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      rating: {
        type: DataTypes.STRING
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
      modelName: "TeacherEligibility",
      tableName: "teacher_eligibilities",
      underscored: true
    }
  );

  return TeacherEligibility;
};

module.exports.TYPES = TYPES;
module.exports.STATUSES = STATUSES;
