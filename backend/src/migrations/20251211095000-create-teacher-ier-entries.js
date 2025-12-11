"use strict";

const REMARK_STATUSES = ["pending", "qualified", "disqualified"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("teacher_ier_entries", {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      teacher_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: "Users", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE"
      },
      application_code: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      application_year: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      sequence_number: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      grade_level: {
        type: Sequelize.STRING,
        allowNull: true
      },
      target_position: {
        type: Sequelize.STRING,
        allowNull: true
      },
      selected_education_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "teacher_educations", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      },
      selected_training_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "teacher_trainings", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      },
      selected_experience_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "teacher_experiences", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      },
      selected_eligibility_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "teacher_eligibilities", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      },
      training_hours_total: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      experience_years_total: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0
      },
      performance_status: {
        type: Sequelize.STRING,
        allowNull: true
      },
      remark_status: {
        type: Sequelize.ENUM(...REMARK_STATUSES),
        allowNull: false,
        defaultValue: "pending"
      },
      remark_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      },
      remark_role: {
        type: Sequelize.STRING,
        allowNull: true
      },
      remarked_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      remark_note: {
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

    await queryInterface.addIndex("teacher_ier_entries", ["application_year", "sequence_number"], {
      unique: true,
      name: "teacher_ier_year_sequence_unique"
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("teacher_ier_entries", "teacher_ier_year_sequence_unique");
    await queryInterface.dropTable("teacher_ier_entries");
    await queryInterface.sequelize.query("DROP TYPE IF EXISTS \"enum_teacher_ier_entries_remark_status\";");
  }
};
