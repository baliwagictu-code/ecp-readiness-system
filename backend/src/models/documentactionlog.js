"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class DocumentActionLog extends Model {
    static associate(models) {
      DocumentActionLog.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });

      DocumentActionLog.belongsTo(models.User, {
        foreignKey: "actorId",
        as: "actor"
      });
    }
  }

  DocumentActionLog.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      actorId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      actorRole: {
        type: DataTypes.STRING,
        allowNull: false
      },
      section: {
        type: DataTypes.STRING,
        allowNull: false
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false
      },
      details: {
        type: DataTypes.TEXT
      }
    },
    {
      sequelize,
      modelName: "DocumentActionLog",
      tableName: "document_action_logs",
      underscored: true
    }
  );

  return DocumentActionLog;
};
