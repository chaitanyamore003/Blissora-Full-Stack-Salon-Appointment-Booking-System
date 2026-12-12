"use strict";

const { Staff, Users, Service } = require("../models");
const { Op, UniqueConstraintError, Transaction } = require("sequelize");

const ApiError = require("../utils/ApiError");
const { SORT_OPTIONS } = require("../constants/staff.constants");

const sequelize = Staff.sequelize;

const PUBLIC_STAFF_ATTRIBUTES = ["id", "bio", "experienceYears"];

const PUBLIC_SERVICE_ATTRIBUTES = [
  "id",
  "name",
  "description",
  "price",
  "durationMinutes",
  "bufferMinutes",
  "category",
  "imageUrl",
];

// Configure public user association
const publicUserInclude = () => ({
  model: Users,
  as: "user",
  attributes: ["id", "name"],
  where: {
    isActive: true,
    role: "STAFF",
  },
  required: true,
});

// Find an eligible public staff member
const findPublicStaff = async (id) => {
  const staff = await Staff.findOne({
    attributes: PUBLIC_STAFF_ATTRIBUTES,

    where: {
      id,
      isActive: true,
    },

    include: [publicUserInclude()],
  });

  if (!staff) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
  }

  return staff;
};

// Fetch active services assigned to staff
const findActiveServices = async (staff) => {
  const services = await staff.getServices({
    attributes: PUBLIC_SERVICE_ATTRIBUTES,

    where: {
      isActive: true,
    },

    joinTableAttributes: [],

    order: [
      ["name", "ASC"],
      ["id", "ASC"],
    ],
  });

  return services.map((service) => ({
    ...service.toJSON(),
    price: Number(service.price),
  }));
};

// List active staff with pagination
const listStaff = async (payload) => {
  const { page, limit, sort } = payload;

  const offset = (page - 1) * limit;

  const order = SORT_OPTIONS[sort] || SORT_OPTIONS.default;

  const result = await Staff.findAndCountAll({
    attributes: PUBLIC_STAFF_ATTRIBUTES,

    where: {
      isActive: true,
    },

    include: [publicUserInclude()],

    limit,
    offset,
    order,
  });

  return {
    staff: result.rows,
    pagination: {
      total: result.count,
      page,
      limit,
      totalPages: Math.ceil(result.count / limit),
    },
  };
};

// Get staff details with active services
const getStaffById = async (id) => {
  const staff = await findPublicStaff(id);

  const services = await findActiveServices(staff);

  return {
    ...staff.toJSON(),
    services,
  };
};

// Get services offered by a staff member
const getStaffServices = async (id) => {
  const staff = await findPublicStaff(id);

  return await findActiveServices(staff);
};

// Start a managed database transaction
const staffTransaction = (callback) => {
  return sequelize.transaction(
    {
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    },
    callback,
  );
};

// Find and lock staff and associated user
const findAdminStaff = async (id, transaction) => {
  const reference = await Staff.findByPk(id, {
    attributes: ["id", "userId"],
    transaction,
  });

  if (!reference) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
  }

  const user = await Users.findByPk(reference.userId, {
    attributes: ["id", "role", "isActive"],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  const staff = await Staff.findByPk(id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!staff || !user) {
    throw new ApiError(404, "STAFF_NOT_FOUND", "Staff member not found");
  }

  return { staff, user };
};

// Verify associated user eligibility
const ensureEligibleStaffUser = (user) => {
  if (!user.isActive || user.role !== "STAFF") {
    throw new ApiError(
      409,
      "STAFF_USER_INELIGIBLE",
      "Associated user must be active and have the STAFF role",
    );
  }
};

// Format admin staff response
const serializeAdminStaff = (staff) => ({
  id: staff.id,
  userId: staff.userId,
  bio: staff.bio,
  experienceYears: staff.experienceYears,
  isActive: staff.isActive,
  createdAt: staff.createdAt,
  updatedAt: staff.updatedAt,
});

// Create staff profile and promote user
const createStaff = async (payload) => {
  const { userId, bio = null, experienceYears = 0 } = payload;

  try {
    return await staffTransaction(async (transaction) => {
      const user = await Users.findByPk(userId, {
        attributes: ["id", "role", "isActive"],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!user) {
        throw new ApiError(404, "USER_NOT_FOUND", "User not found");
      }

      if (!user.isActive) {
        throw new ApiError(
          403,
          "USER_INACTIVE",
          "Cannot create staff for an inactive user",
        );
      }

      if (user.role === "ADMIN") {
        throw new ApiError(
          409,
          "INVALID_USER_ROLE",
          "Admin accounts cannot become staff",
        );
      }

      const existingStaff = await Staff.findOne({
        where: { userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (existingStaff) {
        throw new ApiError(
          409,
          "STAFF_ALREADY_EXISTS",
          "Staff profile already exists for this user",
        );
      }

      if (user.role === "CUSTOMER") {
        await user.update({ role: "STAFF" }, { transaction });
      }

      const staff = await Staff.create(
        {
          userId,
          bio,
          experienceYears,
          isActive: true,
        },
        { transaction },
      );

      return serializeAdminStaff(staff);
    });
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw new ApiError(
        409,
        "STAFF_ALREADY_EXISTS",
        "Staff profile already exists for this user",
      );
    }

    throw err;
  }
};

// Update staff profile fields
const updateStaff = async (id, payload) => {
  return staffTransaction(async (transaction) => {
    const { staff, user } = await findAdminStaff(id, transaction);

    if (payload.isActive === true) {
      ensureEligibleStaffUser(user);
    }

    const updates = {};

    if (payload.bio !== undefined) {
      updates.bio = payload.bio;
    }

    if (payload.experienceYears !== undefined) {
      updates.experienceYears = payload.experienceYears;
    }

    if (payload.isActive !== undefined) {
      updates.isActive = payload.isActive;
    }

    await staff.update(updates, { transaction });

    return serializeAdminStaff(staff);
  });
};

// Soft delete a staff profile
const deleteStaff = async (id) => {
  return staffTransaction(async (transaction) => {
    const { staff } = await findAdminStaff(id, transaction);

    if (staff.isActive) {
      await staff.update({ isActive: false }, { transaction });
    }

    return {
      id: staff.id,
      isActive: staff.isActive,
    };
  });
};

// Replace assigned services for staff
const assignStaffServices = async (id, payload) => {
  const { serviceIds } = payload;

  return staffTransaction(async (transaction) => {
    const { staff, user } = await findAdminStaff(id, transaction);

    if (!staff.isActive) {
      throw new ApiError(
        409,
        "STAFF_INACTIVE",
        "Cannot assign services to inactive staff",
      );
    }

    ensureEligibleStaffUser(user);

    let services = [];

    if (serviceIds.length > 0) {
      services = await Service.findAll({
        attributes: ["id"],

        where: {
          id: {
            [Op.in]: serviceIds,
          },
          isActive: true,
        },

        order: [["id", "ASC"]],

        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (services.length !== serviceIds.length) {
        throw new ApiError(
          400,
          "INVALID_SERVICE_IDS",
          "One or more services do not exist or are inactive",
        );
      }
    }

    await staff.setServices(services, { transaction });

    return {
      staffId: staff.id,
      serviceIds: services.map((service) => service.id),
    };
  });
};

module.exports = {
  listStaff,
  getStaffById,
  getStaffServices,
  createStaff,
  updateStaff,
  deleteStaff,
  assignStaffServices,
};
