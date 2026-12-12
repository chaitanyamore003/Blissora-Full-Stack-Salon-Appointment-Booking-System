"use strict";

const { Op } = require("sequelize");
const { Users } = require("../models");
const ApiError = require("../utils/ApiError");

const USER_ATTRIBUTES = [
  "id",
  "name",
  "email",
  "phone",
  "role",
  "isActive",
  "createdAt",
  "updatedAt",
];

// Verify that the logged-in admin is active
const ensureActiveAdmin = async (adminId) => {
  const admin = await Users.findByPk(adminId, {
    attributes: ["id", "role", "isActive"],
  });

  if (!admin || !admin.isActive || admin.role !== "ADMIN") {
    throw new ApiError(
      403,
      "ADMIN_REQUIRED",
      "An active admin account is required",
    );
  }
};

// List users with search, filters and pagination
const listAdminUsers = async (adminId, query) => {
  await ensureActiveAdmin(adminId);

  const { role, isActive, search, page, limit } = query;

  const where = {};

  if (role !== undefined) {
    where.role = role;
  }

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  if (search) {
    where[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await Users.findAndCountAll({
    where,
    attributes: USER_ATTRIBUTES,

    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],

    limit,
    offset: (page - 1) * limit,
  });

  return {
    users: rows,

    pagination: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

// Get an individual user's details
const getAdminUser = async (adminId, userId) => {
  await ensureActiveAdmin(adminId);

  const user = await Users.findByPk(userId, {
    attributes: USER_ATTRIBUTES,
  });

  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  }

  return user;
};

// Activate or deactivate a customer or staff account
const updateAdminUserStatus = async (adminId, userId, payload) => {
  const user = await getAdminUser(adminId, userId);

  if (user.role === "ADMIN") {
    throw new ApiError(
      403,
      "ADMIN_STATUS_CHANGE_NOT_ALLOWED",
      "Admin account status cannot be modified",
    );
  }

  await user.update({
    isActive: payload.isActive,
  });

  return user;
};

module.exports = {
  listAdminUsers,
  getAdminUser,
  updateAdminUserStatus,
};
