"use strict";

const bcrypt = require("bcrypt");

module.exports = {
  async up(queryInterface) {
    const adminEmail = "admin@admin.com";
    const adminPassword = "Admin123!";
    const adminRoleId = "admin";

    const existing = await queryInterface.rawSelect(
      "Users",
      {
        where: { email: adminEmail }
      },
      ["id"]
    );

    if (existing) {
      return;
    }

    const passwordHash = await bcrypt.hash(adminPassword, 10);

    await queryInterface.bulkInsert("Users", [
      {
        email: adminEmail,
        passwordHash,
        roleId: adminRoleId,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Users", { email: "admin@admin.com" });
  }
};
