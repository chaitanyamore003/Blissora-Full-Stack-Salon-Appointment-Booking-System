"use strict";

module.exports = {
  // Create salon hours table
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("salon_hours", {
      id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        primaryKey: true,
        autoIncrement: true,
      },

      dayOfWeek: {
        type: Sequelize.TINYINT.UNSIGNED,
        allowNull: false,
        unique: true,
      },

      openTime: {
        type: Sequelize.TIME,
        allowNull: true,
      },

      closeTime: {
        type: Sequelize.TIME,
        allowNull: true,
      },

      isClosed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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

  // Drop salon hours table
  async down(queryInterface) {
    await queryInterface.dropTable("salon_hours");
  },
};
