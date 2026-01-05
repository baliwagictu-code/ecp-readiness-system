"use strict";

const bcrypt = require("bcrypt");

module.exports = {
  async up(queryInterface) {
    const teacherEmail = "teacher@example.com";
    const teacherRoleId = "teacher";

    const existing = await queryInterface.rawSelect(
      "Users",
      {
        where: { email: teacherEmail }
      },
      ["id"]
    );

    if (existing) {
      return;
    }

    const passwordHash = await bcrypt.hash("Teacher123!", 10);

    await queryInterface.bulkInsert("Users", [
      {
        email: teacherEmail,
        passwordHash,
        roleId: teacherRoleId,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Users", { email: "teacher@example.com" });
  }
};
