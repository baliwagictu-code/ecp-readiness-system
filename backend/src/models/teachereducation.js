"use strict";
const { Model } = require("sequelize");

const LEVELS = [
  "Bachelor's Degree",
  "Master's Degree",
  "Doctorate Degree"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

module.exports = (sequelize, DataTypes) => {
  class TeacherEducation extends Model {
    static associate(models) {
      TeacherEducation.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });
    }
  }

  TeacherEducation.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      level: {
        type: DataTypes.ENUM(...LEVELS),
        allowNull: false
      },
      degreeTitle: {
        type: DataTypes.STRING,
        allowNull: false
      },
      majorSpecialization: {
        type: DataTypes.STRING
      },
      school: {
        type: DataTypes.STRING,
        allowNull: false
      },
      isCompleted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      yearGraduated: {
        type: DataTypes.INTEGER
      },
      unitsEarned: {
        type: DataTypes.INTEGER
      },
      lastTermAttended: {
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
      modelName: "TeacherEducation",
      tableName: "teacher_educations",
      underscored: true
    }
  );

  return TeacherEducation;
};

module.exports.LEVELS = LEVELS;
module.exports.STATUSES = STATUSES;
