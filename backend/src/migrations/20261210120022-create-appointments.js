"use strict";

module.exports = {
  // Create appointments table
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("appointments", {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      customerId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      staffId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "staff",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      serviceId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "services",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      serviceName: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },

      durationMinutes: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },

      bufferMinutes: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },

      startDateTime: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      endDateTime: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      occupiedUntil: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      status: {
        type: Sequelize.ENUM(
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
        type: Sequelize.TEXT,
        allowNull: true,
      },

      cancellationReason: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },

      cancelledAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      rescheduledAt: {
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

    await queryInterface.addIndex(
      "appointments",
      ["staffId", "status", "startDateTime", "occupiedUntil"],
      {
        name: "idx_appointments_staff_availability",
      },
    );

    await queryInterface.addIndex(
      "appointments",
      ["customerId", "startDateTime"],
      {
        name: "idx_appointments_customer_date",
      },
    );

    await queryInterface.addIndex("appointments", ["status", "startDateTime"], {
      name: "idx_appointments_status_date",
    });
  },

  // Drop appointments table
  async down(queryInterface) {
    await queryInterface.dropTable("appointments");
  },
};
