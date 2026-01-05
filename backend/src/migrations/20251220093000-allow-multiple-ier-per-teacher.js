"use strict";

module.exports = {
  async up(queryInterface) {
    // Remove unique constraint/index on teacher_id to allow multiple IER entries per teacher
    // Constraint name is sequelize default; ignore errors if it does not exist.
    const table = "teacher_ier_entries";
    const constraintName = "teacher_ier_entries_teacher_id_key";
    try {
      await queryInterface.removeConstraint(table, constraintName);
    } catch (error) {
      console.warn(`Constraint ${constraintName} could not be removed (may not exist):`, error.message);
    }
  },

  async down(queryInterface, Sequelize) {
    // Reinstate uniqueness on teacher_id if rollback is needed
    const table = "teacher_ier_entries";
    const constraintName = "teacher_ier_entries_teacher_id_key";
    try {
      await queryInterface.addConstraint(table, {
        fields: ["teacher_id"],
        type: "unique",
        name: constraintName
      });
    } catch (error) {
      console.warn(`Constraint ${constraintName} could not be added back:`, error.message);
    }
  }
};
