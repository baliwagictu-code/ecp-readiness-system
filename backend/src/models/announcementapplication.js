"use strict";
const { Model } = require("sequelize");

const APPLICATION_STATUSES = ["submitted", "under_review", "accepted", "rejected", "withdrawn"];

module.exports = (sequelize, DataTypes) => {
  class AnnouncementApplication extends Model {
    static associate(models) {
      AnnouncementApplication.belongsTo(models.Announcement, {
        foreignKey: "announcementId",
        as: "announcement"
      });

      AnnouncementApplication.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });

      AnnouncementApplication.belongsTo(models.User, {
        foreignKey: "decisionBy",
        as: "decisionMaker"
      });
    }
  }

  AnnouncementApplication.init(
    {
      announcementId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      applicationCode: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
      },
      status: {
        type: DataTypes.ENUM(...APPLICATION_STATUSES),
        allowNull: false,
        defaultValue: "submitted"
      },
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      },
      decidedAt: {
        type: DataTypes.DATE
      },
      decisionBy: {
        type: DataTypes.INTEGER
      },
      decisionNote: {
        type: DataTypes.TEXT
      }
    },
    {
      sequelize,
      modelName: "AnnouncementApplication",
      tableName: "announcement_applications",
      underscored: true
    }
  );

  return AnnouncementApplication;
};

module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
