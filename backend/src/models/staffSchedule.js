"use strict";

module.exports = (sequelize, DataTypes) => {
  const StaffSchedule = sequelize.define(
    "StaffSchedule",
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

      dayOfWeek: {
        type: DataTypes.TINYINT.UNSIGNED,
        allowNull: false,
        validate: {
          min: 1,
          max: 7,
        },
      },

      startTime: {
        type: DataTypes.TIME,
        allowNull: true,
      },

      endTime: {
        type: DataTypes.TIME,
        allowNull: true,
      },

      isWorking: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      tableName: "staff_schedules",
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ["staffId", "dayOfWeek"],
          name: "unique_staff_schedule_day",
        },
      ],
    },
  );

  // Associate schedule with staff
  StaffSchedule.associate = (models) => {
    StaffSchedule.belongsTo(models.Staff, {
      foreignKey: "staffId",
      as: "staff",
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });
  };

  return StaffSchedule;
};
