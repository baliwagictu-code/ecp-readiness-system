"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class DocumentAssignment extends Model {
    static associate(models) {
      DocumentAssignment.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });

      DocumentAssignment.belongsTo(models.User, {
        foreignKey: "assessorId",
        as: "assessor"
      });

      DocumentAssignment.belongsTo(models.User, {
        foreignKey: "assignedBy",
        as: "assignedByUser"
      });
    }
  }

  DocumentAssignment.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true
      },
      assessorId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      assignedBy: {
        type: DataTypes.INTEGER
      }
    },
    {
      sequelize,
      modelName: "DocumentAssignment",
      tableName: "document_assignments",
      underscored: true
    }
  );

  return DocumentAssignment;
};
