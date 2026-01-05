"use strict";

const ANNOUNCEMENT_STATUSES = ["open", "closed", "archived"];
const APPLICATION_STATUSES = ["submitted", "accepted", "rejected"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("teacher_announcements", {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      title: {
        type: Sequelize.STRING,
        allowNull: true
      },
      position_code: {
        type: Sequelize.STRING,
        allowNull: false
      },
      grade_level_code: {
        type: Sequelize.STRING,
        allowNull: false
      },
      school: {
        type: Sequelize.STRING,
        allowNull: false
      },
      deadline: {
        type: Sequelize.DATE,
        allowNull: false
      },
      vacancies: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      attachment_path: {
        type: Sequelize.STRING,
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM(...ANNOUNCEMENT_STATUSES),
        allowNull: false,
        defaultValue: "open"
      },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      },
      closed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      archived_at: {
        type: Sequelize.DATE,
        allowNull: true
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

    await queryInterface.createTable("announcement_applications", {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      announcement_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "teacher_announcements", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE"
      },
      teacher_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE"
      },
      application_code: {
        type: Sequelize.STRING,
        allowNull: true,
        unique: true
      },
      sequence_number: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM(...APPLICATION_STATUSES),
        allowNull: false,
        defaultValue: "submitted"
      },
      application_year: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      locked_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      submitted_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW")
      },
      processed_at: {
        type: Sequelize.DATE,
        allowNull: true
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

    await queryInterface.addConstraint("announcement_applications", {
      fields: ["announcement_id", "teacher_id"],
      type: "unique",
      name: "announcement_teacher_unique"
    });

    await queryInterface.addIndex("announcement_applications", ["announcement_id", "status"], {
      name: "announcement_applications_status_idx"
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("announcement_applications", "announcement_applications_status_idx");
    await queryInterface.removeConstraint("announcement_applications", "announcement_teacher_unique");
    await queryInterface.dropTable("announcement_applications");
    await queryInterface.sequelize.query("DROP TYPE IF EXISTS \"enum_announcement_applications_status\";");
    await queryInterface.dropTable("teacher_announcements");
    await queryInterface.sequelize.query("DROP TYPE IF EXISTS \"enum_teacher_announcements_status\";");
  }
};
