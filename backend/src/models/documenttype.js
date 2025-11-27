"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class DocumentType extends Model {
    static associate(models) {
      DocumentType.hasMany(models.TeacherDocument, {
        foreignKey: "docType",
        sourceKey: "docType"
      });
    }
  }

  DocumentType.init(
    {
      docType: DataTypes.STRING,
      label: DataTypes.STRING,
      required: DataTypes.BOOLEAN,
    },
    {
      sequelize,
      modelName: "DocumentType",
    }
  );

  return DocumentType;
};
