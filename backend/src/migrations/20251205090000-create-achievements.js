"use strict";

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

module.exports = {
  async up(queryInterface, Sequelize) {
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
      title: { type: Sequelize.STRING, allowNull: false },
      category: { type: Sequelize.ENUM(...CATEGORIES), allowNull: false },
      level: { type: Sequelize.ENUM(...LEVELS), allowNull: false },
      role: { type: Sequelize.ENUM(...ROLES), allowNull: false },
      date_of_achievement: { type: Sequelize.DATEONLY, allowNull: false },
      school_year: { type: Sequelize.STRING, allowNull: false },
      quarter: { type: Sequelize.ENUM(...QUARTERS) },
      short_description: { type: Sequelize.STRING, allowNull: false },
      detailed_narrative: { type: Sequelize.TEXT, allowNull: false },
      ppst_domain: { type: Sequelize.ENUM(...PPST_DOMAINS), allowNull: false },
      ppst_indicator: { type: Sequelize.STRING },
      training_hours: { type: Sequelize.INTEGER },
      issuing_organization: { type: Sequelize.STRING },
      status: { type: Sequelize.ENUM(...STATUSES), allowNull: false, defaultValue: "Pending" },
      reviewer_comments: { type: Sequelize.TEXT },
      verified_by: { type: Sequelize.STRING },
      date_verified: { type: Sequelize.DATE },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") }
    });

    await queryInterface.createTable("achievement_files", {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      achievement_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "achievements", key: "id" },
        onDelete: "CASCADE"
      },
      file_url: { type: Sequelize.STRING, allowNull: false },
      file_name: { type: Sequelize.STRING, allowNull: false },
      file_type: { type: Sequelize.STRING, allowNull: false },
      uploaded_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("achievement_files");
    await queryInterface.dropTable("achievements");
  }
};
