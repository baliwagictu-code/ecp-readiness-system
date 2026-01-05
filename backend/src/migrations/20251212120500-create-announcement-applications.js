"use strict";

const APPLICATION_STATUSES = ["submitted", "under_review", "accepted", "rejected", "withdrawn"];

module.exports = {
  async up(queryInterface, Sequelize) {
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
        references: { model: "announcements", key: "id" },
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
        allowNull: false,
        unique: true
      },
      status: {
        type: Sequelize.ENUM(...APPLICATION_STATUSES),
        allowNull: false,
        defaultValue: "submitted"
      },
      submitted_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW")
      },
      decided_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      decision_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      },
      decision_note: {
        type: Sequelize.TEXT,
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
      type: "unique",
      fields: ["announcement_id", "teacher_id"],
      name: "announcement_applications_unique_teacher"
    });

    await queryInterface.addIndex("announcement_applications", ["announcement_id", "status"], {
      name: "announcement_applications_status_idx"
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("announcement_applications", "announcement_applications_status_idx");
    await queryInterface.removeConstraint("announcement_applications", "announcement_applications_unique_teacher");
    await queryInterface.dropTable("announcement_applications");
    await queryInterface.sequelize.query("DROP TYPE IF EXISTS \"enum_announcement_applications_status\";");
  }
};
