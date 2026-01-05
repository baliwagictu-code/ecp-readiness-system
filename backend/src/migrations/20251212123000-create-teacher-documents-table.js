"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      const tableExists = await queryInterface.sequelize.query(
        "SELECT to_regclass('public.teacher_documents') AS table_name;",
        { transaction }
      );

      const [{ table_name: tableName }] = tableExists[0];

      if (tableName) {
        await transaction.commit();
        return;
      }

      await queryInterface.createTable(
        "teacher_documents",
        {
          id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
          },
          teacher_id: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: "Users", key: "id" },
            onDelete: "CASCADE",
            onUpdate: "CASCADE"
          },
          doc_type: {
            type: Sequelize.STRING,
            allowNull: false
          },
          drive_link: {
            type: Sequelize.STRING,
            allowNull: false
          },
          status: {
            type: Sequelize.STRING,
            allowNull: false,
            defaultValue: "pending"
          },
          admin_feedback: {
            type: Sequelize.TEXT,
            allowNull: true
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
        },
        { transaction }
      );

      await queryInterface.addConstraint("teacher_documents", {
        type: "unique",
        fields: ["teacher_id", "doc_type"],
        name: "teacher_documents_teacher_doc_type_unique",
        transaction
      });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable("teacher_documents");
  }
};
