'use strict';

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define("User", {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING, unique: true, allowNull: false, validate: { isEmail: true } },
    password: { type: DataTypes.STRING, allowNull: false },
    roleId: { type: DataTypes.UUID, allowNull: false }
  });

  User.associate = models => {
    User.belongsTo(models.Role, { foreignKey: "roleId" });
    User.hasOne(models.Teacher, { foreignKey: "userId" });
  };

  return User;
};