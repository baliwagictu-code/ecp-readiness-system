"use strict";

const bcrypt = require("bcrypt");

module.exports = {
  async up(queryInterface) {
    const { User, Role, Teacher } = queryInterface.sequelize.models;
    const teacherEmail = "teacher@example.com";
    const employeeNo = "TCHR-0001";

    const teacherRole = await Role.findOne({ where: { name: "Teacher" } });
    if (!teacherRole) {
      console.error("Teacher role not found. Please run role seeder first.");
      return;
    }

    // Create user for the teacher
    const [user] = await User.findOrCreate({
      where: { email: teacherEmail },
      defaults: {
        email: teacherEmail,
        password: await bcrypt.hash("Teacher123!", 10),
        roleId: teacherRole.id,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });

    // Create teacher profile
    await Teacher.findOrCreate({
      where: { employeeNo: employeeNo },
      defaults: {
        userId: user.id,
        employeeNo: employeeNo,
        name: "Juan Dela Cruz",
        school: "Baliuag University",
        rank: "Teacher I",
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("Teachers", { employeeNo: "TCHR-0001" });
    await queryInterface.bulkDelete("Users", { email: "teacher@example.com" });
  }
};
