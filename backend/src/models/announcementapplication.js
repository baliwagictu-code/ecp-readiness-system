"use strict";
const { Model } = require("sequelize");

const APPLICATION_STATUSES = ["submitted", "accepted", "rejected"];

module.exports = (sequelize, DataTypes) => {
  class AnnouncementApplication extends Model {
    static associate(models) {
      AnnouncementApplication.belongsTo(models.TeacherAnnouncement, {
        foreignKey: "announcementId",
        as: "announcement"
      });

      AnnouncementApplication.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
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
        type: DataTypes.STRING
      },
      sequenceNumber: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      applicationYear: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM(...APPLICATION_STATUSES),
        allowNull: false,
        defaultValue: "submitted"
      },
      lockedAt: {
        type: DataTypes.DATE
      },
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      },
      processedAt: {
        type: DataTypes.DATE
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
