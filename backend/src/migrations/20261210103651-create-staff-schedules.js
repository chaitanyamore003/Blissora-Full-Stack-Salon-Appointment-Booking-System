"use strict";

module.exports = {
  // Create staff schedules table
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("staff_schedules", {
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
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      dayOfWeek: {
        type: Sequelize.TINYINT.UNSIGNED,
        allowNull: false,
      },

      startTime: {
        type: Sequelize.TIME,
        allowNull: true,
      },

      endTime: {
        type: Sequelize.TIME,
        allowNull: true,
      },

      isWorking: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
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

    await queryInterface.addIndex("staff_schedules", ["staffId", "dayOfWeek"], {
      unique: true,
      name: "unique_staff_schedule_day",
    });
  },

  // Drop staff schedules table
  async down(queryInterface) {
    await queryInterface.dropTable("staff_schedules");
  },
};
