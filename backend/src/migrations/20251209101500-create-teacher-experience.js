"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("teacher_experiences", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      teacher_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "Users",
          key: "id"
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      document_type: {
        type: Sequelize.ENUM("Service Record (SR)", "Certificate of Employment (COE)"),
        allowNull: false
      },
      employer_name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      position_title: {
        type: Sequelize.STRING,
        allowNull: false
      },
      experience_type: {
        type: Sequelize.ENUM("Teaching", "Related", "Non-teaching"),
        allowNull: false
      },
      start_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      end_date: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      is_current: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      evidence_link: {
        type: Sequelize.STRING,
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM("Pending", "Returned", "Approved", "Rejected"),
        allowNull: false,
        defaultValue: "Pending"
      },
      reviewer_comments: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn("NOW")
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn("NOW")
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("teacher_experiences");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_teacher_experiences_document_type";'
    );
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_teacher_experiences_experience_type";'
    );
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_teacher_experiences_status";'
    );
  }
};
