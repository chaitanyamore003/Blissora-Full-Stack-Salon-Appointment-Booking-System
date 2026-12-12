"use strict";

// Assumes validated input from the validation middleware.

// Import Service model
const { Service } = require("../models");

// Import sorting whitelist and custom error class
const { SORT_OPTIONS } = require("../constants/service.constants");
const ApiError = require("../utils/ApiError");

/**
 * Get all active services with optional category filtering,
 * sorting and pagination.
 */
const listServices = async ({ category, sort, page = 1, limit = 10 }) => {
  page = Math.max(1, Number(page) || 1);
  limit = Math.min(100, Math.max(1, Number(limit) || 10));

  const where = { isActive: true };

  if (category) {
    where.category = category;
  }

  const order = SORT_OPTIONS[sort] || SORT_OPTIONS.default;
  const offset = (page - 1) * limit;

  const { rows, count } = await Service.findAndCountAll({
    where,
    order,
    limit,
    offset,
  });

  return {
    services: rows.map((s) => ({
      ...s.toJSON(),
      price: Number(s.price),
    })),

    pagination: {
      page,
      limit,
      totalItems: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get a single active service using its ID.
 */
const getServiceById = async (id) => {
  const service = await Service.findOne({
    where: {
      id,
      isActive: true,
    },
  });

  if (!service) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  return {
    ...service.toJSON(),
    price: Number(service.price),
  };
};

/**
 * Get all unique categories from active services.
 */
const listCategories = async () => {
  const categories = await Service.findAll({
    attributes: ["category"],
    where: {
      isActive: true,
    },
    group: ["category"],
    raw: true,
  });

  return categories.map((c) => c.category);
};

/**
 * Create a new service.
 */
const createService = async (payload) => {
  try {
    const service = await Service.create(payload);

    return {
      ...service.toJSON(),
      price: Number(service.price),
    };
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      throw new ApiError(
        409,
        "SERVICE_ALREADY_EXISTS",
        "Service already exists",
      );
    }

    throw err;
  }
};

/**
 * Update an existing service.
 * Admins can update inactive services too.
 */
const updateService = async (id, payload) => {
  const service = await Service.findByPk(id);
  if (!service)
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");

  if (payload.name !== undefined) service.name = payload.name;
  if (payload.description !== undefined)
    service.description = payload.description;
  if (payload.category !== undefined) service.category = payload.category;
  if (payload.price !== undefined) service.price = payload.price;
  if (payload.durationMinutes !== undefined)
    service.durationMinutes = payload.durationMinutes; // ← fixed
  if (payload.bufferMinutes !== undefined)
    service.bufferMinutes = payload.bufferMinutes; // ← added
  if (payload.imageUrl !== undefined) service.imageUrl = payload.imageUrl; // ← added

  await service.save();
  return { ...service.toJSON(), price: Number(service.price) };
};

/**
 * Deactivate a service.
 */
const deactivateService = async (id) => {
  const [affected] = await Service.update(
    { isActive: false },
    { where: { id } },
  );

  if (affected === 0) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  const service = await Service.findByPk(id);

  return {
    ...service.toJSON(),
    price: Number(service.price),
  };
};

/**
 * Set service active/inactive status.
 */
const setServiceStatus = async (id, isActive) => {
  const [affected] = await Service.update({ isActive }, { where: { id } });

  if (affected === 0) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  const service = await Service.findByPk(id);

  return {
    ...service.toJSON(),
    price: Number(service.price),
  };
};

// Export all service functions
module.exports = {
  listServices,
  getServiceById,
  listCategories,
  createService,
  updateService,
  deactivateService,
  setServiceStatus,
};
