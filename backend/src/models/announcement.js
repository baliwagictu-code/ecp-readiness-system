"use strict";
const { Model } = require("sequelize");

const LEVELS = ["ES", "JHS", "SHS", "SPED", "ALS"];
const STATUSES = ["draft", "open", "closed", "archived"];

module.exports = (sequelize, DataTypes) => {
  class Announcement extends Model {
    static associate(models) {
      Announcement.belongsTo(models.Position, {
        foreignKey: "positionId",
        as: "position"
      });

      Announcement.belongsTo(models.User, {
        foreignKey: "createdBy",
        as: "creator"
      });

      Announcement.belongsTo(models.User, {
        foreignKey: "updatedBy",
        as: "updater"
      });

      Announcement.hasMany(models.AnnouncementApplication, {
        foreignKey: "announcementId",
        as: "applications"
      });
    }
  }

  Announcement.init(
    {
      positionId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      level: {
        type: DataTypes.ENUM(...LEVELS),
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
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      description: {
        type: DataTypes.TEXT
      },
      attachmentUrl: {
        type: DataTypes.STRING
      },
      status: {
        type: DataTypes.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: "open"
      },
      lockedAt: {
        type: DataTypes.DATE
      },
      closedAt: {
        type: DataTypes.DATE
      },
      archivedAt: {
        type: DataTypes.DATE
      },
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      updatedBy: {
        type: DataTypes.INTEGER
      }
    },
    {
      sequelize,
      modelName: "Announcement",
      tableName: "announcements",
      underscored: true
    }
  );

  return Announcement;
};

module.exports.LEVELS = LEVELS;
module.exports.STATUSES = STATUSES;
