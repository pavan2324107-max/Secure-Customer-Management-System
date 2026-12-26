const { z } = require('zod');

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const createCustomerSchema = {
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
    company: z.string().trim().max(120).optional().default(''),
    city: z.string().trim().min(2, 'City is required').max(80),
    address: z.string().trim().max(300).optional().default(''),
    status: z.enum(['active', 'inactive']).optional().default('active'),
    assignedTo: z.string().regex(objectIdRegex, 'Invalid assignee ID').optional().nullable(),
  }),
};

const updateCustomerSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().min(7).max(20).optional(),
    company: z.string().trim().max(120).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    address: z.string().trim().max(300).optional(),
    status: z.enum(['active', 'inactive', 'archived']).optional(),
    assignedTo: z.string().regex(objectIdRegex, 'Invalid assignee ID').optional().nullable(),
  }),
};

const listCustomerQuerySchema = {
  query: z.object({
    search: z.string().trim().max(80).optional(),
    status: z.enum(['active', 'inactive', 'archived', '']).optional(),
    city: z.string().trim().max(80).optional(),
    assignedTo: z.string().regex(objectIdRegex).optional(),
    createdBy: z.string().regex(objectIdRegex).optional(),
    sortBy: z.enum(['createdAt', 'fullName', 'city', 'status']).optional().default('createdAt'),
    order: z.enum(['asc', 'desc']).optional().default('desc'),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  }),
};

const createNoteSchema = {
  body: z.object({
    content: z.string().trim().min(1, 'Note cannot be empty').max(2000),
    isPinned: z.boolean().optional().default(false),
  }),
};

const createFollowUpSchema = {
  body: z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
    description: z.string().trim().max(1000).optional().default(''),
    scheduledAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Valid date/time required'),
    priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
    assignedTo: z.string().regex(objectIdRegex).optional(),
  }),
};

const updateFollowUpSchema = {
  body: z.object({
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().trim().max(1000).optional(),
    scheduledAt: z
      .string()
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Valid date/time required')
      .optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    status: z.enum(['pending', 'completed', 'cancelled']).optional(),
  }),
};

const updateRoleSchema = {
  body: z.object({
    role: z.enum(['admin', 'manager', 'staff']),
    managerId: z.string().regex(objectIdRegex).optional().nullable(),
  }),
};

const updateStatusSchema = {
  body: z.object({
    isActive: z.boolean(),
    approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  }),
};

const reminderSchema = {
  body: z.object({
    followUpId: z.string().regex(objectIdRegex, 'Valid follow-up ID required'),
  }),
};

const settingsSchema = {
  body: z.object({
    organizationName: z.string().trim().min(2).max(100).optional(),
    defaultPageSize: z.coerce.number().int().min(5).max(100).optional(),
    followUpReminderDays: z.coerce.number().int().min(0).max(30).optional(),
  }),
};

module.exports = {
  createCustomerSchema,
  updateCustomerSchema,
  listCustomerQuerySchema,
  createNoteSchema,
  createFollowUpSchema,
  updateFollowUpSchema,
  updateRoleSchema,
  updateStatusSchema,
  reminderSchema,
  settingsSchema,
};
