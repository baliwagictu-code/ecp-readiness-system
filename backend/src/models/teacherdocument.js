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
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "teacher_id"
      },
      docType: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "doc_type"
      },
      driveLink: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "drive_link"
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending"
      },
      adminFeedback: {
        type: DataTypes.TEXT,
        field: "admin_feedback"
      }
    },
    {
      sequelize,
      modelName: "TeacherDocument",
      tableName: "teacher_documents",
      underscored: true
    }
  );

  return TeacherDocument;
};
