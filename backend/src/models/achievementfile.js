"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class AchievementFile extends Model {
    static associate(models) {
      AchievementFile.belongsTo(models.Achievement, {
        foreignKey: "achievementId",
        as: "achievement"
      });
    }
  }

  AchievementFile.init(
    {
      achievementId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      fileUrl: {
        type: DataTypes.STRING,
        allowNull: false
      },
      fileName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      fileType: {
        type: DataTypes.STRING,
        allowNull: false
      },
      uploadedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      sequelize,
      modelName: "AchievementFile",
      tableName: "achievement_files",
      underscored: true
    }
  );

  return AchievementFile;
};
