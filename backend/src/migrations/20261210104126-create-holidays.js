"use strict";

module.exports = {
  // Create holidays table
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("holidays", {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
        unique: true,
      },

      reason: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },

      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });
  },

  // Drop holidays table
  async down(queryInterface) {
    await queryInterface.dropTable("holidays");
  },
};
