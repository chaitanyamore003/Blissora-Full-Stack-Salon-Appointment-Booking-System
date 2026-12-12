"use strict";

const { Op } = require("sequelize");

const { Users, Service, Staff } = require("../models");

// List all services for admin management
const listAdminServices = async (query) => {
  const { search, isActive, page, limit } = query;

  const where = {};

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  if (search) {
    where[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { category: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await Service.unscoped().findAndCountAll({
    where,

    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],

    limit,
    offset: (page - 1) * limit,
  });

  return {
    services: rows.map((service) => ({
      ...service.get({ plain: true }),
      price: Number(service.price),
    })),

    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

// List all staff members with account and service details
const listAdminStaff = async (query) => {
  const { search, isActive, page, limit } = query;

  const where = {};
  const userWhere = {};

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  if (search) {
    userWhere[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await Staff.unscoped().findAndCountAll({
    where,

    include: [
      {
        model: Users.unscoped(),
        as: "user",

        attributes: ["id", "name", "email", "phone", "role", "isActive"],

        where: userWhere,
        required: true,
      },

      {
        model: Service.unscoped(),
        as: "services",

        attributes: ["id", "name", "isActive"],

        through: {
          attributes: [],
        },

        required: false,
      },
    ],

    distinct: true,

    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],

    limit,
    offset: (page - 1) * limit,
  });

  return {
    staff: rows,

    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

module.exports = {
  listAdminServices,
  listAdminStaff,
};
