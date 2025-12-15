"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = [
      { name: "coi_vs_proficient", type: Sequelize.INTEGER },
      { name: "coi_vs_highly_proficient", type: Sequelize.INTEGER },
      { name: "coi_vs_distinguished", type: Sequelize.INTEGER },
      { name: "ncoi_vs_proficient", type: Sequelize.INTEGER },
      { name: "ncoi_vs_highly_proficient", type: Sequelize.INTEGER },
      { name: "ncoi_vs_distinguished", type: Sequelize.INTEGER },
      { name: "coi_outstanding_proficient", type: Sequelize.INTEGER },
      { name: "coi_outstanding_highly_proficient", type: Sequelize.INTEGER },
      { name: "coi_outstanding_distinguished", type: Sequelize.INTEGER },
      { name: "ncoi_outstanding_proficient", type: Sequelize.INTEGER },
      { name: "ncoi_outstanding_highly_proficient", type: Sequelize.INTEGER },
      { name: "ncoi_outstanding_distinguished", type: Sequelize.INTEGER }
    ];

    for (const column of columns) {
      await queryInterface.addColumn("ipcrf", column.name, {
        type: column.type,
        allowNull: true
      });
    }
  },

  async down(queryInterface) {
    const columns = [
      "coi_vs_proficient",
      "coi_vs_highly_proficient",
      "coi_vs_distinguished",
      "ncoi_vs_proficient",
      "ncoi_vs_highly_proficient",
      "ncoi_vs_distinguished",
      "coi_outstanding_proficient",
      "coi_outstanding_highly_proficient",
      "coi_outstanding_distinguished",
      "ncoi_outstanding_proficient",
      "ncoi_outstanding_highly_proficient",
      "ncoi_outstanding_distinguished"
    ];

    for (const column of columns) {
      await queryInterface.removeColumn("ipcrf", column);
    }
  }
};
