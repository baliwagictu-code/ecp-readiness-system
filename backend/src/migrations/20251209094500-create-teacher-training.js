"use strict";

const TRAINING_TYPES = [
  "Seminar",
  "Webinar",
  "INSET",
  "Workshop",
  "LAC Session",
  "Course"
];

const LEVELS = [
  "School",
  "District",
  "Division",
  "Regional",
  "National",
  "International"
];

const MODALITIES = [
  "Face-to-face",
  "Online",
  "Blended"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("teacher_trainings", {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      teacher_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onDelete: "CASCADE"
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false
      },
      provider: {
        type: Sequelize.STRING,
        allowNull: false
      },
      start_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      end_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      hours: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      training_type: {
        type: Sequelize.ENUM(...TRAINING_TYPES)
      },
      level: {
        type: Sequelize.ENUM(...LEVELS)
      },
      modality: {
        type: Sequelize.ENUM(...MODALITIES)
      },
      evidence_link: {
        type: Sequelize.STRING,
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: "Pending"
      },
      reviewer_comments: {
        type: Sequelize.TEXT
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW")
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW")
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("teacher_trainings");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_trainings_training_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_trainings_level";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_trainings_modality";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_trainings_status";');
  }
};
