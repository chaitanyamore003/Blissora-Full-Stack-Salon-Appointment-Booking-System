const { z } = require("zod");

// Update profile validation
const updateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .optional(),

    phone: z.string().trim().optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.phone !== undefined,
    "At least one field is required to update",
  );

// Change password validation
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),

    newPassword: z.string().min(6, "Password must be at least 6 characters"),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  });

module.exports = {
  updateUserSchema,
  changePasswordSchema,
};
