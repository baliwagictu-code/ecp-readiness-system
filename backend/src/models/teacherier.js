"use strict";
const { Model } = require("sequelize");

const REMARK_STATUSES = ["pending", "qualified", "disqualified"];

module.exports = (sequelize, DataTypes) => {
  class TeacherIER extends Model {
    static associate(models) {
      TeacherIER.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });

      TeacherIER.belongsTo(models.User, {
        foreignKey: "remarkBy",
        as: "remarkAuthor"
      });

      TeacherIER.belongsTo(models.TeacherEducation, {
        foreignKey: "selectedEducationId",
        as: "selectedEducation"
      });

      TeacherIER.belongsTo(models.TeacherTraining, {
        foreignKey: "selectedTrainingId",
        as: "selectedTraining"
      });

      TeacherIER.belongsTo(models.TeacherExperience, {
        foreignKey: "selectedExperienceId",
        as: "selectedExperience"
      });

      TeacherIER.belongsTo(models.TeacherEligibility, {
        foreignKey: "selectedEligibilityId",
        as: "selectedEligibility"
      });

      TeacherIER.belongsTo(models.Position, {
        foreignKey: "positionId",
        as: "position"
      });
    }
  }

  TeacherIER.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true
      },
      applicationCode: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
      },
      applicationYear: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      sequenceNumber: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      positionId: {
        type: DataTypes.INTEGER
      },
      gradeLevel: {
        type: DataTypes.STRING
      },
      targetPosition: {
        type: DataTypes.STRING
      },
      selectedEducationId: {
        type: DataTypes.INTEGER
      },
      selectedTrainingId: {
        type: DataTypes.INTEGER
      },
      selectedExperienceId: {
        type: DataTypes.INTEGER
      },
      selectedEligibilityId: {
        type: DataTypes.INTEGER
      },
      trainingHoursTotal: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      experienceYearsTotal: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0
      },
      performanceStatus: {
        type: DataTypes.STRING
      },
      remarkStatus: {
        type: DataTypes.ENUM(...REMARK_STATUSES),
        allowNull: false,
        defaultValue: "pending"
      },
      remarkBy: {
        type: DataTypes.INTEGER
      },
      remarkRole: {
        type: DataTypes.STRING
      },
      remarkedAt: {
        type: DataTypes.DATE
      },
      remarkNote: {
        type: DataTypes.TEXT
      }
    },
    {
      sequelize,
      modelName: "TeacherIER",
      tableName: "teacher_ier_entries",
      underscored: true
    }
  );

  return TeacherIER;
};

module.exports.REMARK_STATUSES = REMARK_STATUSES;
