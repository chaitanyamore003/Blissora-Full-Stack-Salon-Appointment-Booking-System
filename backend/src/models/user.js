"use strict";

const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Users extends Model {
    static associate(models) {
      Users.hasMany(models.RefreshToken, {
        foreignKey: "userId",
        as: "refreshTokens",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      });

      Users.hasMany(models.Appointment, {
        foreignKey: "customerId",
        as: "appointments",
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      });
    }
  }

  Users.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },

      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },

      phone: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      // SHA-256 hash of the raw password reset token.
      // The raw token is emailed to the user and never stored.
      resetTokenHash: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },

      // Expiry timestamp for the reset token.
      resetTokenExpiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      role: {
        type: DataTypes.ENUM("CUSTOMER", "STAFF", "ADMIN"),
        allowNull: false,
        defaultValue: "CUSTOMER",
      },

      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      modelName: "Users",
      timestamps: true,
    },
  );

  return Users;
};
