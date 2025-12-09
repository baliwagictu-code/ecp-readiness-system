"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDefinition = await queryInterface.describeTable("DocumentTypes");

    if (!tableDefinition.isActive) {
      await queryInterface.addColumn("DocumentTypes", "isActive", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      });
    }

    if (!tableDefinition.allowUpload) {
      await queryInterface.addColumn("DocumentTypes", "allowUpload", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const tableDefinition = await queryInterface.describeTable("DocumentTypes");

    if (tableDefinition.allowUpload) {
      await queryInterface.removeColumn("DocumentTypes", "allowUpload");
    }

    if (tableDefinition.isActive) {
      await queryInterface.removeColumn("DocumentTypes", "isActive");
    }
  },
};
