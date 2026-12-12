"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Users", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.DataTypes.BIGINT,
      },

      name: {
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
      },

      email: {
        type: Sequelize.DataTypes.STRING,
        allowNull: false,
        unique: true,
      },

      phone: {
        type: Sequelize.DataTypes.STRING,
        allowNull: true,
      },

      password: {
        type: Sequelize.DataTypes.STRING(255),
        allowNull: false,
      },

      role: {
        type: Sequelize.DataTypes.ENUM("CUSTOMER", "STAFF", "ADMIN"),
        allowNull: false,
        defaultValue: "CUSTOMER",
      },

      isActive: {
        type: Sequelize.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },

      createdAt: {
        allowNull: false,
        type: Sequelize.DataTypes.DATE,
      },

      updatedAt: {
        allowNull: false,
        type: Sequelize.DataTypes.DATE,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("Users");
  },
};
