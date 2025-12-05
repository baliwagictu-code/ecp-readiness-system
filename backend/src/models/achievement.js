"use strict";
const { Model } = require("sequelize");

const CATEGORIES = [
  "Training/Seminar",
  "Award/Recognition",
  "Coaching Achievement",
  "Project/Program",
  "Research/Innovation",
  "Community Involvement",
  "Leadership/Coordinator Role",
  "Contest Participation (Teacher)",
  "Contest Participation (Coach)",
  "Instructional Material Creation"
];

const LEVELS = ["School", "District", "Division", "Regional", "National", "International"];

const ROLES = [
  "Participant",
  "Organizer",
  "Speaker/Resource Person",
  "Coach/Trainer",
  "Project Lead",
  "Researcher",
  "Facilitator"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];
const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];
const PPST_DOMAINS = [
  "Domain 1",
  "Domain 2",
  "Domain 3",
  "Domain 4",
  "Domain 5",
  "Domain 6",
  "Domain 7"
];

module.exports = (sequelize, DataTypes) => {
  class Achievement extends Model {
    static associate(models) {
      Achievement.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });

      Achievement.hasMany(models.AchievementFile, {
        foreignKey: "achievementId",
        as: "files",
        onDelete: "CASCADE"
      });
    }
  }

  Achievement.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false
      },
      category: {
        type: DataTypes.ENUM(...CATEGORIES),
        allowNull: false
      },
      level: {
        type: DataTypes.ENUM(...LEVELS),
        allowNull: false
      },
      role: {
        type: DataTypes.ENUM(...ROLES),
        allowNull: false
      },
      dateOfAchievement: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      schoolYear: {
        type: DataTypes.STRING,
        allowNull: false
      },
      quarter: {
        type: DataTypes.ENUM(...QUARTERS)
      },
      shortDescription: {
        type: DataTypes.STRING,
        allowNull: false
      },
      detailedNarrative: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      ppstDomain: {
        type: DataTypes.ENUM(...PPST_DOMAINS),
        allowNull: false
      },
      ppstIndicator: {
        type: DataTypes.STRING
      },
      trainingHours: {
        type: DataTypes.INTEGER
      },
      issuingOrganization: {
        type: DataTypes.STRING
      },
      status: {
        type: DataTypes.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: "Pending"
      },
      reviewerComments: {
        type: DataTypes.TEXT
      },
      verifiedBy: {
        type: DataTypes.STRING
      },
      dateVerified: {
        type: DataTypes.DATE
      }
    },
    {
      sequelize,
      modelName: "Achievement",
      tableName: "achievements",
      underscored: true
    }
  );

  return Achievement;
};

module.exports.CATEGORIES = CATEGORIES;
module.exports.LEVELS = LEVELS;
module.exports.ROLES = ROLES;
module.exports.STATUSES = STATUSES;
module.exports.QUARTERS = QUARTERS;
module.exports.PPST_DOMAINS = PPST_DOMAINS;
