"use strict";

const bcrypt = require("bcrypt");

module.exports = {
  async up(queryInterface) {
    const { User, Role } = queryInterface.sequelize.models;
    const adminEmail = "admin@admin.com";

    // Find the Admin role
    const adminRole = await Role.findOne({ where: { name: "Admin" } });
    if (!adminRole) {
      console.error("Admin role not found. Please run the role seeder first.");
      return;
    }

    // Use findOrCreate to prevent duplicates
    await User.findOrCreate({
      where: { email: adminEmail },
      defaults: {
        email: adminEmail,
        password: await bcrypt.hash("Admin123!", 10),
        roleId: adminRole.id,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Users", { email: "admin@admin.com" });
  }
};
