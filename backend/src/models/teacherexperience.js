"use strict";
const { Model } = require("sequelize");
const { findPositionByLabel } = require("../constants/positionTitles");

const DOCUMENT_TYPES = [
  "Service Record (SR)",
  "Certificate of Employment (COE)"
];

const EXPERIENCE_TYPES = [
  "Teaching",
  "Related",
  "Non-teaching"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

function calculateYears(startDate, endDate, isCurrent) {
  if (!startDate) return null;

  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return null;

  const rawEnd = endDate ? new Date(endDate) : null;
  const end = rawEnd && !Number.isNaN(rawEnd.getTime()) ? rawEnd : new Date();
  const effectiveEnd = isCurrent || !rawEnd ? new Date() : end;

  if (effectiveEnd < start) return 0;

  const diffMs = effectiveEnd.getTime() - start.getTime();
  const years = diffMs / (1000 * 60 * 60 * 24 * 365.25);
  return Math.round(years * 100) / 100;
}

module.exports = (sequelize, DataTypes) => {
  class TeacherExperience extends Model {
    static associate(models) {
      TeacherExperience.belongsTo(models.User, {
        foreignKey: "teacherId",
        as: "teacher"
      });
    }
  }

  TeacherExperience.init(
    {
      teacherId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "teacher_id"
      },
      documentType: {
        type: DataTypes.ENUM(...DOCUMENT_TYPES),
        allowNull: false,
        field: "document_type"
      },
      employerName: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "employer_name"
      },
      positionTitle: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "position_title",
        validate: {
          isAllowed(value) {
            if (!findPositionByLabel(value)) {
              throw new Error(`Unsupported position title: ${value}`);
            }
          }
        }
      },
      experienceType: {
        type: DataTypes.ENUM(...EXPERIENCE_TYPES),
        allowNull: false,
        field: "experience_type"
      },
      startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: "start_date"
      },
      endDate: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: "end_date"
      },
      isCurrent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: "is_current"
      },
      evidenceLink: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "evidence_link"
      },
      status: {
        type: DataTypes.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: "Pending"
      },
      reviewerComments: {
        type: DataTypes.TEXT,
        field: "reviewer_comments"
      },
      yearsOfExperience: {
        type: DataTypes.VIRTUAL,
        get() {
          const start = this.getDataValue("startDate");
          const end = this.getDataValue("endDate");
          const current = this.getDataValue("isCurrent");
          return calculateYears(start, end, current);
        }
      }
    },
    {
      sequelize,
      modelName: "TeacherExperience",
      tableName: "teacher_experiences",
      underscored: true
    }
  );

  return TeacherExperience;
};

module.exports.DOCUMENT_TYPES = DOCUMENT_TYPES;
module.exports.EXPERIENCE_TYPES = EXPERIENCE_TYPES;
module.exports.STATUSES = STATUSES;
module.exports.calculateYears = calculateYears;
