"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Staff extends Model {
    static associate(models) {
      // One Staff profile belongs to one User.
      Staff.belongsTo(models.Users, {
        foreignKey: "userId",
        as: "user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      });

      // One Staff member can provide multiple Services.
      Staff.belongsToMany(models.Service, {
        through: "staff_services",
        foreignKey: "staffId",
        otherKey: "serviceId",
        as: "services",
      });

      Staff.hasMany(models.StaffSchedule, {
        foreignKey: "staffId",
        as: "schedules",
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      });

      Staff.hasMany(models.StaffLeave, {
        foreignKey: "staffId",
        as: "leaves",
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      });

      Staff.hasMany(models.Appointment, {
        foreignKey: "staffId",
        as: "appointments",
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      });
    }
  }

  Staff.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      userId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        unique: true,
      },

      bio: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      experienceYears: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },

      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: "Staff",
      tableName: "staff",
      timestamps: true,
    },
  );

  return Staff;
};
