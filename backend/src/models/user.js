"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // A user (teacher) has many submitted documents
      User.hasMany(models.TeacherDocument, {
        foreignKey: "teacherId",
      });

      User.hasMany(models.TeacherEducation, {
        foreignKey: "teacherId",
        as: "educations"
      });

      User.hasMany(models.TeacherEligibility, {
        foreignKey: "teacherId",
        as: "eligibilities"
      });

      User.hasMany(models.TeacherTraining, {
        foreignKey: "teacherId",
        as: "trainings"
      });

      User.hasMany(models.TeacherExperience, {
        foreignKey: "teacherId",
        as: "experiences"
      });

      User.hasOne(models.DocumentAssignment, {
        foreignKey: "teacherId",
        as: "documentAssignment"
      });

      User.hasMany(models.DocumentAssignment, {
        foreignKey: "assessorId",
        as: "assignedTeachers"
      });

      User.hasMany(models.DocumentActionLog, {
        foreignKey: "teacherId",
        as: "documentActionLogs"
      });

      User.hasMany(models.DocumentActionLog, {
        foreignKey: "actorId",
        as: "documentActions"
      });
    }
  }

  User.init(
    {
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      passwordHash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      roleId: {
        type: DataTypes.STRING,  // 'admin', 'teacher', 'assessor'
        allowNull: false,
      }
    },
    {
      sequelize,
      modelName: "User",
    }
  );

  return User;
};
