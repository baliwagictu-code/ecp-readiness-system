"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("positions", {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
      },
      code: {
        type: Sequelize.STRING,
        allowNull: false
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false
      },
      display_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW")
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW")
      }
    });

    await queryInterface.addIndex("positions", ["code"], {
      unique: true,
      name: "positions_code_unique"
    });

    await queryInterface.addIndex("positions", ["title"], {
      unique: true,
      name: "positions_title_unique"
    });

    await queryInterface.addColumn("teacher_ier_entries", "position_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: "positions", key: "id" },
      onDelete: "SET NULL",
      onUpdate: "CASCADE"
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("teacher_ier_entries", "position_id");
    await queryInterface.removeIndex("positions", "positions_code_unique");
    await queryInterface.removeIndex("positions", "positions_title_unique");
    await queryInterface.dropTable("positions");
  }
};
