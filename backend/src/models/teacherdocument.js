"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class TeacherDocument extends Model {
    static associate(models) {
      TeacherDocument.belongsTo(models.User, {
        foreignKey: "teacherId",
      });

      TeacherDocument.belongsTo(models.DocumentType, {
        foreignKey: "docType",
        targetKey: "docType"
      });
    }
  }

  TeacherDocument.init(
    {
      teacherId: DataTypes.INTEGER,
      docType: DataTypes.STRING,
      driveLink: DataTypes.STRING,
      status: DataTypes.STRING,
      adminFeedback: DataTypes.STRING
    },
    {
      sequelize,
      modelName: "TeacherDocument",
    }
  );

  return TeacherDocument;
};
