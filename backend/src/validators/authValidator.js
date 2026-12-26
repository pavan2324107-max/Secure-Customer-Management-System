const { z } = require('zod');

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/\d/, 'Password must include a number')
  .regex(/[^A-Za-z0-9]/, 'Password must include a special character');

const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
    password: passwordRule,
    phone: z.string().trim().max(20).optional().or(z.literal('')),
    // Role intentionally omitted — backend always enforces 'staff'
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
    password: z.string().min(1, 'Password is required').max(72),
  }),
};

const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z.string().trim().max(20).optional().or(z.literal('')),
  }),
};

const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required').max(72),
    newPassword: passwordRule,
  }),
};

const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  }),
};

const resetPasswordSchema = {
  body: z.object({
    token: z.string().trim().min(20, 'Invalid reset token').max(200),
    newPassword: passwordRule,
  }),
};

const adminResetPasswordSchema = {
  body: z.object({
    newPassword: passwordRule,
  }),
};

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  adminResetPasswordSchema,
};
