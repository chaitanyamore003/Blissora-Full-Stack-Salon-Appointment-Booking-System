"use strict";

module.exports = (sequelize, DataTypes) => {
  const Appointment = sequelize.define(
    "Appointment",
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      customerId: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },

      staffId: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },

      serviceId: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },

      serviceName: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },

      durationMinutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      bufferMinutes: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      startDateTime: {
        type: DataTypes.DATE,
        allowNull: false,
      },

      endDateTime: {
        type: DataTypes.DATE,
        allowNull: false,
      },

      occupiedUntil: {
        type: DataTypes.DATE,
        allowNull: false,
      },

      status: {
        type: DataTypes.ENUM(
          "PENDING_PAYMENT",
          "CONFIRMED",
          "COMPLETED",
          "CANCELLED",
          "NO_SHOW",
          "EXPIRED",
        ),
        allowNull: false,
      },

      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      cancellationReason: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },

      cancelledAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      rescheduledAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      reminderSent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      tableName: "appointments",
      timestamps: true,

      indexes: [
        {
          fields: ["staffId", "status", "startDateTime", "occupiedUntil"],
          name: "idx_appointments_staff_availability",
        },
        {
          fields: ["customerId", "startDateTime"],
          name: "idx_appointments_customer_date",
        },
        {
          fields: ["status", "startDateTime"],
          name: "idx_appointments_status_date",
        },
      ],
    },
  );

  // Associate appointment with customer, staff and service
  Appointment.associate = (models) => {
    Appointment.belongsTo(models.Users, {
      foreignKey: "customerId",
      as: "customer",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });

    Appointment.belongsTo(models.Staff, {
      foreignKey: "staffId",
      as: "staff",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });

    Appointment.belongsTo(models.Service, {
      foreignKey: "serviceId",
      as: "service",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
    Appointment.hasOne(models.Payment, {
      foreignKey: "appointmentId",
      as: "payment",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
    Appointment.hasOne(models.Review, {
      foreignKey: "appointmentId",
      as: "review",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
  };

  return Appointment;
};
