"use strict";

const LEVELS = ["ES", "JHS", "SHS", "SPED", "ALS"];
const STATUSES = ["draft", "open", "closed", "archived"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("announcements", {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      position_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "positions", key: "id" },
        onDelete: "RESTRICT",
        onUpdate: "CASCADE"
      },
      level: {
        type: Sequelize.ENUM(...LEVELS),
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
        allowNull: false,
        defaultValue: 1
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      attachment_url: {
        type: Sequelize.STRING,
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM(...STATUSES),
        allowNull: false,
        defaultValue: "open"
      },
      locked_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      closed_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      archived_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE"
      },
      updated_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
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

    await queryInterface.addIndex("announcements", ["status", "deadline"], {
      name: "announcements_status_deadline_idx"
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("announcements", "announcements_status_deadline_idx");
    await queryInterface.dropTable("announcements");
    await queryInterface.sequelize.query("DROP TYPE IF EXISTS \"enum_announcements_level\";");
    await queryInterface.sequelize.query("DROP TYPE IF EXISTS \"enum_announcements_status\";");
  }
};
