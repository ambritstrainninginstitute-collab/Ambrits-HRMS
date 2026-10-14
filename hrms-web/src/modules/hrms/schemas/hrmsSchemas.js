import { z } from 'zod';

/**
 * Zod schema for Employee Profile editing & creation
 */
export const employeeProfileSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must not exceed 80 characters'),
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(100, 'Email must not exceed 100 characters'),
  personalEmail: z
    .string()
    .email('Please enter a valid personal email address')
    .max(100, 'Email must not exceed 100 characters')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .refine((val) => !val || !val.trim() || val.trim() === '—' || val.trim() === '-' || /^(\+91[\s-]?)?[0-9]{10}$/.test(val.trim()), 'Phone must be empty or a valid 10-digit number (e.g. 9391993919 or +91 9391993919)')
    .optional()
    .or(z.literal('')),
  dateOfBirth: z
    .string()
    .optional()
    .refine((val) => !val || !isNaN(Date.parse(val)), 'Invalid birth date'),
  panNumber: z
    .string()
    .optional()
    .refine((val) => !val || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(val.trim().toUpperCase()), 'PAN must be in the format ABCDE1234F'),
  address: z
    .string()
    .max(250, 'Address must not exceed 250 characters')
    .optional(),
  emergencyName: z
    .string()
    .max(80, 'Contact name too long')
    .optional(),
  emergencyPhone: z
    .string()
    .refine((val) => !val || !val.trim() || val.trim() === '—' || val.trim() === '-' || /^(\+91[\s-]?)?[0-9]{10}$/.test(val.trim()), 'Invalid 10-digit emergency phone')
    .optional()
    .or(z.literal('')),
  emergencyRelation: z
    .string()
    .max(50, 'Relation too long')
    .optional(),
  designation: z
    .string()
    .min(2, 'Designation / job title is required'),
  department: z
    .string()
    .min(2, 'Department is required'),
  manager: z
    .string()
    .optional(),
  joiningDate: z
    .string()
    .optional(),
  employmentType: z
    .string()
    .optional(),
  workLocation: z
    .string()
    .optional(),
  allowWFH: z
    .boolean()
    .optional(),
  baseSalary: z
    .coerce
    .number()
    .min(0, 'Salary must be a non-negative number')
    .max(10000000, 'Salary exceeds maximum limit'),
  cycleCutoffDay: z
    .coerce
    .number()
    .int('Cycle day must be an integer')
    .min(1, 'Cycle day must be between 1 and 28')
    .max(28, 'Cycle day must be between 1 and 28'),
  salaryStructure: z
    .string()
    .optional(),
  payDay: z
    .string()
    .optional(),
  bankName: z
    .string()
    .max(80, 'Bank name too long')
    .optional(),
  accountHolder: z
    .string()
    .max(80, 'Account holder name too long')
    .optional(),
  accountNumber: z
    .string()
    .refine((val) => !val || /^[0-9]{9,18}$/.test(val), 'Account number must be 9-18 digits')
    .optional(),
  ifsc: z
    .string()
    .refine((val) => !val || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(val.toUpperCase()), 'IFSC must match format (e.g. SBIN0001234)')
    .optional(),
  status: z
    .string()
    .optional(),
});

/**
 * Zod schema for Leave Application (with cross-field date validation)
 */
export const leaveApplicationSchema = z.object({
  employeeId: z
    .string()
    .min(1, 'Employee ID is required'),
  leaveType: z
    .string()
    .min(1, 'Leave category is required'),
  startDate: z
    .string()
    .min(1, 'Start date is required')
    .refine((val) => !isNaN(Date.parse(val)), 'Invalid start date format'),
  endDate: z
    .string()
    .min(1, 'End date is required')
    .refine((val) => !isNaN(Date.parse(val)), 'Invalid end date format'),
  reason: z
    .string()
    .min(3, 'Please provide a reason with at least 3 characters')
    .max(300, 'Reason must not exceed 300 characters'),
}).refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end >= start;
  },
  {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  }
);

/**
 * Zod schema for Helpdesk Tickets
 */
export const helpdeskTicketSchema = z.object({
  subject: z
    .string()
    .min(3, 'Ticket subject must be at least 3 characters')
    .max(120, 'Subject must not exceed 120 characters'),
  category: z
    .string()
    .min(1, 'Please select a ticket category'),
  priority: z
    .enum(['Low', 'Medium', 'High', 'Urgent'], {
      errorMap: () => ({ message: 'Invalid priority selection' }),
    }),
  detail: z
    .string()
    .max(1000, 'Detail must not exceed 1000 characters')
    .optional(),
  employeeName: z
    .string()
    .min(1, 'Employee name is required'),
});
