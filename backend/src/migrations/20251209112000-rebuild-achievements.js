"use strict";

const CATEGORIES = [
  "Awards & Recognition",
  "Research Output / Action Research",
  "Innovation / Instructional Material Developed",
  "Coaching & Mentoring",
  "Demonstration Teaching (School/Division/Regional)",
  "Community Involvement / Leadership",
  "LAC Facilitation / Learning & Development Contributor",
  "Others (Specify)"
];

const LEVELS = [
  "School",
  "District",
  "Division",
  "Regional",
  "National",
  "International"
];

const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

const LEGACY_TYPES = [
  "enum_achievements_category",
  "enum_achievements_level",
  "enum_achievements_role",
  "enum_achievements_quarter",
  "enum_achievements_ppst_domain",
  "enum_achievements_status"
];

module.exports = {
  async up(queryInterface, Sequelize) {
    // Drop legacy tables if they exist; ignore errors when absent
    await queryInterface.dropTable("achievement_files", { cascade: true }).catch(() => {});
    await queryInterface.dropTable("achievements", { cascade: true }).catch(() => {});

    for (const typeName of LEGACY_TYPES) {
      await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "${typeName}";`).catch(() => {});
    }

    await queryInterface.createTable("achievements", {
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
      category: {
        type: Sequelize.ENUM(...CATEGORIES),
        allowNull: false
      },
      other_category_detail: {
        type: Sequelize.STRING,
        allowNull: true
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false
      },
      year: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      role_contribution: {
        type: Sequelize.STRING,
        allowNull: true
      },
      level: {
        type: Sequelize.ENUM(...LEVELS),
        allowNull: true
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
  },

  async down(queryInterface) {
    await queryInterface.dropTable("achievements");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_achievements_category";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_achievements_level";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_achievements_status";');
  }
};
