"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("Users", "firstName", {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn("Users", "lastName", {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn("Users", "middleName", {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn("Users", "employeeId", {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true
    });
    await queryInterface.addColumn("Users", "positionCode", {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn("Users", "gradeLevelCode", {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn("Users", "school", {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn("Users", "contactNumber", {
      type: Sequelize.STRING,
      allowNull: true
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("Users", "contactNumber");
    await queryInterface.removeColumn("Users", "school");
    await queryInterface.removeColumn("Users", "gradeLevelCode");
    await queryInterface.removeColumn("Users", "positionCode");
    await queryInterface.removeColumn("Users", "employeeId");
    await queryInterface.removeColumn("Users", "middleName");
    await queryInterface.removeColumn("Users", "lastName");
    await queryInterface.removeColumn("Users", "firstName");
  }
};
