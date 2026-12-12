"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("staff_services", {
      id: {
        type: Sequelize.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      staffId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "staff",
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },

      serviceId: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: {
          model: "services",
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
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

    // Prevent duplicate staff-service assignments.
    await queryInterface.addIndex("staff_services", ["staffId", "serviceId"], {
      unique: true,
      name: "unique_staff_service",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("staff_services");
  },
};
