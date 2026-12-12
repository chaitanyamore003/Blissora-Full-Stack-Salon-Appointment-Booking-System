"use strict";

module.exports = (sequelize, DataTypes) => {
  const StaffLeave = sequelize.define(
    "StaffLeave",
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      staffId: {
        type: DataTypes.BIGINT,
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

      reason: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
    },
    {
      tableName: "staff_leaves",
      timestamps: true,
      indexes: [
        {
          fields: ["staffId", "startDateTime", "endDateTime"],
          name: "idx_staff_leaves_range",
        },
      ],
    },
  );

  // Associate leave with staff
  StaffLeave.associate = (models) => {
    StaffLeave.belongsTo(models.Staff, {
      foreignKey: "staffId",
      as: "staff",
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });
  };

  return StaffLeave;
};
