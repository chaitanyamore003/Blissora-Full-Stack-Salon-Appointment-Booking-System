"use strict";

module.exports = (sequelize, DataTypes) => {
  const Payment = sequelize.define(
    "Payment",
    {
      id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },

      appointmentId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        unique: true,
      },

      razorpayOrderId: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },

      razorpayPaymentId: {
        type: DataTypes.STRING(100),
        allowNull: true,
        unique: true,
      },

      amountPaise: {
        type: DataTypes.BIGINT,
        allowNull: false,
        validate: {
          isInt: true,
          min: 100,
        },
      },

      currency: {
        type: DataTypes.STRING(3),
        allowNull: false,
        defaultValue: "INR",
      },

      status: {
        type: DataTypes.ENUM("PENDING", "PAID", "EXPIRED"),
        allowNull: false,
        defaultValue: "PENDING",
      },

      paidAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "payments",
      timestamps: true,
    },
  );

  // Associate payment with its appointment
  Payment.associate = (models) => {
    Payment.belongsTo(models.Appointment, {
      foreignKey: "appointmentId",
      as: "appointment",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
  };

  return Payment;
};
