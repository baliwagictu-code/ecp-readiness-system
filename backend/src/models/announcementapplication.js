"use strict";
const { Model } = require("sequelize");

<<<<<<< HEAD
const APPLICATION_STATUSES = ["submitted", "under_review", "accepted", "rejected", "withdrawn"];
=======
const APPLICATION_STATUSES = ["submitted", "accepted", "rejected"];
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd

module.exports = (sequelize, DataTypes) => {
  class AnnouncementApplication extends Model {
    static associate(models) {
<<<<<<< HEAD
      AnnouncementApplication.belongsTo(models.Announcement, {
=======
      AnnouncementApplication.belongsTo(models.TeacherAnnouncement, {
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
        foreignKey: "announcementId",
        as: "announcement"
      });

      AnnouncementApplication.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });
<<<<<<< HEAD

      AnnouncementApplication.belongsTo(models.User, {
        foreignKey: "decisionBy",
        as: "decisionMaker"
      });
=======
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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
<<<<<<< HEAD
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
=======
        type: DataTypes.STRING
      },
      sequenceNumber: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      applicationYear: {
        type: DataTypes.INTEGER,
        allowNull: false
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      },
      status: {
        type: DataTypes.ENUM(...APPLICATION_STATUSES),
        allowNull: false,
        defaultValue: "submitted"
      },
<<<<<<< HEAD
=======
      lockedAt: {
        type: DataTypes.DATE
      },
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
      submittedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      },
<<<<<<< HEAD
      decidedAt: {
        type: DataTypes.DATE
      },
      decisionBy: {
        type: DataTypes.INTEGER
      },
      decisionNote: {
        type: DataTypes.TEXT
=======
      processedAt: {
        type: DataTypes.DATE
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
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
