"use strict";

const { Op } = require("sequelize");

const POSITIONS = [
  { code: "TII", title: "Teacher II", order: 10 },
  { code: "TIII", title: "Teacher III", order: 20 },
  { code: "TIV", title: "Teacher IV", order: 30 },
  { code: "TV", title: "Teacher V", order: 40 },
  { code: "TVI", title: "Teacher VI", order: 50 },
  { code: "TVII", title: "Teacher VII", order: 60 },
  { code: "MTI", title: "Master Teacher I", order: 70 },
  { code: "MTII", title: "Master Teacher II", order: 80 },
  { code: "MTIII", title: "Master Teacher III", order: 90 },
  { code: "MTIV", title: "Master Teacher IV", order: 100 },
  { code: "MTV", title: "Master Teacher V", order: 110 }
];

module.exports = {
  async up(queryInterface) {
    const timestamp = new Date();
    await queryInterface.bulkInsert(
      "positions",
      POSITIONS.map((position) => ({
        code: position.code,
        title: position.title,
        display_order: position.order,
        is_active: true,
        created_at: timestamp,
        updated_at: timestamp
      }))
    );

    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const position of POSITIONS) {
        await queryInterface.sequelize.query(
          `UPDATE teacher_ier_entries
             SET position_id = (
               SELECT id FROM positions WHERE code = :code LIMIT 1
             )
           WHERE position_id IS NULL
             AND (
               target_position ILIKE :title
               OR target_position ILIKE :code
             );`,
          {
            transaction,
            replacements: {
              code: position.code,
              title: position.title
            }
          }
        );
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("positions", {
      code: { [Op.in]: POSITIONS.map((position) => position.code) }
    });
  }
};
