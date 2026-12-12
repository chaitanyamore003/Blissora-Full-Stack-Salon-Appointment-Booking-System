"use strict";

module.exports = {
  // Create staff leaves table
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("staff_leaves", {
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

      startDateTime: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      endDateTime: {
        type: Sequelize.DATE,
        allowNull: false,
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

    await queryInterface.addIndex(
      "staff_leaves",
      ["staffId", "startDateTime", "endDateTime"],
      {
        name: "idx_staff_leaves_range",
      },
    );
  },

  // Drop staff leaves table
  async down(queryInterface) {
    await queryInterface.dropTable("staff_leaves");
  },
};
