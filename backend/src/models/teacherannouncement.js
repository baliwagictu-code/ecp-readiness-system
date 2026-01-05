"use strict";
const { Model } = require("sequelize");

const ANNOUNCEMENT_STATUSES = ["open", "closed", "archived"];

module.exports = (sequelize, DataTypes) => {
  class TeacherAnnouncement extends Model {
    static associate(models) {
      TeacherAnnouncement.belongsTo(models.User, {
        foreignKey: "createdBy",
        as: "creator"
      });

      TeacherAnnouncement.hasMany(models.AnnouncementApplication, {
        foreignKey: "announcementId",
        as: "applications"
      });
    }
  }

  TeacherAnnouncement.init(
    {
      title: {
        type: DataTypes.STRING,
        allowNull: true
      },
      positionCode: {
        type: DataTypes.STRING,
        allowNull: false
      },
      gradeLevelCode: {
        type: DataTypes.STRING,
        allowNull: false
      },
      school: {
        type: DataTypes.STRING,
        allowNull: false
      },
      deadline: {
        type: DataTypes.DATE,
        allowNull: false
      },
      vacancies: {
        type: DataTypes.INTEGER
      },
      description: {
        type: DataTypes.TEXT
      },
      attachmentPath: {
        type: DataTypes.STRING
      },
      status: {
        type: DataTypes.ENUM(...ANNOUNCEMENT_STATUSES),
        allowNull: false,
        defaultValue: "open"
      },
      closedAt: {
        type: DataTypes.DATE
      },
      archivedAt: {
        type: DataTypes.DATE
      }
    },
    {
      sequelize,
      modelName: "TeacherAnnouncement",
      tableName: "teacher_announcements",
      underscored: true
    }
  );

  return TeacherAnnouncement;
};

module.exports.ANNOUNCEMENT_STATUSES = ANNOUNCEMENT_STATUSES;
