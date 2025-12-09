"use strict";

const LEVELS = [
  "Bachelor's Degree",
  "Master's Degree",
  "Doctorate Degree"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("teacher_educations", {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        allowNull: false,
        autoIncrement: true
      },
      teacher_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onDelete: "CASCADE"
      },
      level: {
        type: Sequelize.ENUM(...LEVELS),
        allowNull: false
      },
      degree_title: {
        type: Sequelize.STRING,
        allowNull: false
      },
      major_specialization: {
        type: Sequelize.STRING
      },
      school: {
        type: Sequelize.STRING,
        allowNull: false
      },
      is_completed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      year_graduated: {
        type: Sequelize.INTEGER
      },
      units_earned: {
        type: Sequelize.INTEGER
      },
      last_term_attended: {
        type: Sequelize.STRING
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
    await queryInterface.dropTable("teacher_educations");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_educations_level";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_educations_status";');
  }
};
