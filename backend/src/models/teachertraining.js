"use strict";
const { Model } = require("sequelize");

const TRAINING_TYPES = [
  "Seminar",
  "Webinar",
  "INSET",
  "Workshop",
  "LAC Session",
  "Course"
];

const LEVELS = [
  "School",
  "District",
  "Division",
  "Regional",
  "National",
  "International"
];

const MODALITIES = [
  "Face-to-face",
  "Online",
  "Blended"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

module.exports = (sequelize, DataTypes) => {
  class TeacherTraining extends Model {
    static associate(models) {
      TeacherTraining.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });
    }
  }

  TeacherTraining.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false
      },
      provider: {
        type: DataTypes.STRING,
        allowNull: false
      },
      startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      endDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      hours: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      trainingType: {
        type: DataTypes.ENUM(...TRAINING_TYPES)
      },
      level: {
        type: DataTypes.ENUM(...LEVELS)
      },
      modality: {
        type: DataTypes.ENUM(...MODALITIES)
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
      modelName: "TeacherTraining",
      tableName: "teacher_trainings",
      underscored: true
    }
  );

  return TeacherTraining;
};

module.exports.TRAINING_TYPES = TRAINING_TYPES;
module.exports.LEVELS = LEVELS;
module.exports.MODALITIES = MODALITIES;
module.exports.STATUSES = STATUSES;
