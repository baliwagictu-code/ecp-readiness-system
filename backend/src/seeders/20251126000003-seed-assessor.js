"use strict";

const bcrypt = require("bcrypt");

module.exports = {
  async up(queryInterface) {
    const assessorEmail = "assessor@example.com";
    const assessorRoleId = "assessor";

    const existing = await queryInterface.rawSelect(
      "Users",
      {
        where: { email: assessorEmail }
      },
      ["id"]
    );

    if (existing) {
      return;
    }

    const passwordHash = await bcrypt.hash("Assessor123!", 10);

    await queryInterface.bulkInsert("Users", [
      {
        email: assessorEmail,
        passwordHash,
        roleId: assessorRoleId,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Users", { email: "assessor@example.com" });
  }
};
