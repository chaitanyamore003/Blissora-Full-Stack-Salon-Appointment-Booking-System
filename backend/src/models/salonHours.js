"use strict";

module.exports = (sequelize, DataTypes) => {
  const SalonHours = sequelize.define(
    "SalonHours",
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      dayOfWeek: {
        type: DataTypes.TINYINT.UNSIGNED,
        allowNull: false,
        unique: true,
        validate: {
          min: 1,
          max: 7,
        },
      },

      openTime: {
        type: DataTypes.TIME,
        allowNull: true,
      },

      closeTime: {
        type: DataTypes.TIME,
        allowNull: true,
      },

      isClosed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "salon_hours",
      timestamps: true,
    },
  );

  return SalonHours;
};
