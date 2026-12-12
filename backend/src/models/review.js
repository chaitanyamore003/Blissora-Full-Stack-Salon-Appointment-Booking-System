"use strict";

module.exports = (sequelize, DataTypes) => {
  const Review = sequelize.define(
    "Review",
    {
      id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },

      appointmentId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        unique: true,
      },

      rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          isInt: true,
          min: 1,
          max: 5,
        },
      },

      comment: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      staffReply: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      repliedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "reviews",
      timestamps: true,
    },
  );

  // Associate review with its appointment
  Review.associate = (models) => {
    Review.belongsTo(models.Appointment, {
      foreignKey: "appointmentId",
      as: "appointment",
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
  };

  return Review;
};
