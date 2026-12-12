"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("payments", {
      id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },

      appointmentId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        unique: true,
        references: {
          model: "appointments",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      razorpayOrderId: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },

      razorpayPaymentId: {
        type: Sequelize.STRING(100),
        allowNull: true,
        unique: true,
      },

      amountPaise: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },

      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: "INR",
      },

      status: {
        type: Sequelize.ENUM("PENDING", "PAID", "EXPIRED"),
        allowNull: false,
        defaultValue: "PENDING",
      },

      paidAt: {
        type: Sequelize.DATE,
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

  async down(queryInterface) {
    await queryInterface.dropTable("payments");
  },
};
