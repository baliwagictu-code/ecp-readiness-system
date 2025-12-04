"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkUpdate(
        "DocumentTypes",
        { isActive: false, allowUpload: false },
        { docType: "ratings" },
        { transaction }
      );
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkUpdate(
        "DocumentTypes",
        { isActive: true, allowUpload: true },
        { docType: "ratings" },
        { transaction }
      );
    });
  },
};
