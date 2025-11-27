"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // A user (teacher) has many submitted documents
      User.hasMany(models.TeacherDocument, {
        foreignKey: "teacherId",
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
