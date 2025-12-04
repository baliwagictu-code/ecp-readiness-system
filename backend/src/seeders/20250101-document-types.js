"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    return queryInterface.bulkInsert("DocumentTypes", [
      {
        docType: "employment",
        label: "Certificate of Employment",
        required: true,
        isActive: true,
        allowUpload: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        docType: "rftp",
        label: "RFTP",
        required: true,
        isActive: true,
        allowUpload: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        docType: "torDiploma",
        label: "TOR + Diploma",
        required: true,
        isActive: true,
        allowUpload: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        docType: "serviceRecord",
        label: "Service Record + Latest Appointment",
        required: true,
        isActive: true,
        allowUpload: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        docType: "pds",
        label: "PDS (CS Form 212, Revised 2025)",
        required: true,
        isActive: true,
        allowUpload: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);
  },

  async down(queryInterface, Sequelize) {
    return queryInterface.bulkDelete("DocumentTypes", null, {});
  }
};
