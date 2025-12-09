"use strict";

const TYPES = [
  "LET",
  "PBET",
  "RA 1080"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("teacher_eligibilities", {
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
      eligibility_type: {
        type: Sequelize.ENUM(...TYPES),
        allowNull: false
      },
      prc_license_number: {
        type: Sequelize.STRING
      },
      examination_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      rating: {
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
    await queryInterface.dropTable("teacher_eligibilities");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_eligibilities_eligibility_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_teacher_eligibilities_status";');
  }
};
