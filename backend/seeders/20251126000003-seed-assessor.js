"use strict";

const bcrypt = require("bcrypt");

module.exports = {
  async up(queryInterface) {
    const { User, Role } = queryInterface.sequelize.models;
    const assessorEmail = "assessor@example.com";

    const assessorRole = await Role.findOne({ where: { name: "Assessor" } });
    if (!assessorRole) {
      console.error("Assessor role not found. Please run role seeder first.");
      return;
    }

    await User.findOrCreate({
      where: { email: assessorEmail },
      defaults: {
        email: assessorEmail,
        password: await bcrypt.hash("Assessor123!", 10),
        roleId: assessorRole.id,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Users", { email: "assessor@example.com" });
  }
};
