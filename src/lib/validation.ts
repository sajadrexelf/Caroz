import { z } from 'zod';
import { isSafeMediaUrl } from '../utils/format.ts';

export const vehicleCategorySchema = z.enum([
  'SEDAN',
  'SUV',
  'CROSSOVER',
  'SPORTS',
  'HATCHBACK',
]);

export const vehicleStatusSchema = z.enum([
  'ACTIVE',
  'INACTIVE',
  'SOLD',
  'PENDING_REVIEW',
]);

export const verificationStatusSchema = z.enum([
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'SUSPENDED',
]);

export const userRoleSchema = z.enum([
  'ADMIN',
  'DEALERSHIP_OWNER',
  'DEALERSHIP_STAFF',
]);

const safeUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((val) => val === '' || isSafeMediaUrl(val), {
    message: 'آدرس تصویر نامعتبر است.',
  });

export const vehicleCreateSchema = z
  .object({
    brand: z.string().trim().min(1, 'برند خودرو الزامی است').max(80),
    model: z.string().trim().min(1, 'مدل خودرو الزامی است').max(80),
    trim: z.string().trim().max(80).optional().default(''),
    category: vehicleCategorySchema.default('SEDAN'),
    year: z.coerce.number().int().min(1980, 'سال تولید نامعتبر است').max(2027),
    mileage: z.coerce.number().int().min(0, 'کارکرد نمی‌تواند منفی باشد').max(2_000_000),
    color: z.string().trim().min(1, 'رنگ خودرو الزامی است').max(60),
    bodyCondition: z.string().trim().min(1, 'وضعیت بدنه الزامی است').max(80),
    price: z.coerce.number().int().positive().max(10_000_000_000_000).nullable().optional(),
    priceNegotiable: z.boolean().default(false),
    description: z.string().trim().max(4000).optional().default(''),
    status: vehicleStatusSchema.optional().default('ACTIVE'),
    images: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(1000)
          .refine((val) => isSafeMediaUrl(val), { message: 'آدرس تصویر نامعتبر است.' }),
      )
      .max(12)
      .optional()
      .default([]),
  })
  .refine((data) => data.priceNegotiable || (typeof data.price === 'number' && data.price > 0), {
    message: 'قیمت خودرو را وارد کنید یا گزینه توافقی را انتخاب نمایید.',
    path: ['price'],
  });

export const vehicleUpdateSchema = z.object({
  brand: z.string().trim().min(1).max(80).optional(),
  model: z.string().trim().min(1).max(80).optional(),
  trim: z.string().trim().max(80).optional(),
  category: vehicleCategorySchema.optional(),
  year: z.coerce.number().int().min(1980).max(2027).optional(),
  mileage: z.coerce.number().int().min(0).max(2_000_000).optional(),
  color: z.string().trim().min(1).max(60).optional(),
  bodyCondition: z.string().trim().min(1).max(80).optional(),
  price: z.coerce.number().int().positive().max(10_000_000_000_000).nullable().optional(),
  priceNegotiable: z.boolean().optional(),
  description: z.string().trim().max(4000).optional(),
  status: vehicleStatusSchema.optional(),
  images: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(1000)
        .refine((val) => isSafeMediaUrl(val), { message: 'آدرس تصویر نامعتبر است.' }),
    )
    .max(12)
    .optional(),
});

export const dealershipUpsertSchema = z.object({
  name: z.string().trim().min(2, 'نام نمایشگاه الزامی است').max(120),
  managerName: z.string().trim().min(2, 'نام مدیر الزامی است').max(100),
  phone: z.string().trim().min(6, 'شماره تماس معتبر وارد کنید').max(30),
  city: z.string().trim().min(2, 'شهر الزامی است').max(60),
  address: z.string().trim().max(300).optional().default(''),
  logoUrl: safeUrlSchema.optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
});

export const inquiryCreateSchema = z.object({
  vehicleId: z.coerce.number().int().positive().nullable().optional(),
  dealershipId: z.coerce.number().int().positive().nullable().optional(),
  senderName: z.string().trim().min(2, 'نام و نام خانوادگی الزامی است').max(100),
  senderPhone: z.string().trim().min(7, 'شماره تماس معتبر وارد کنید').max(30),
  senderDealership: z.string().trim().max(120).optional().default(''),
  message: z.string().trim().min(5, 'پیام خود را کامل‌تر بنویسید').max(2000),
});

export const verificationActionSchema = z.object({
  status: verificationStatusSchema,
  notes: z.string().trim().max(1000).optional().default(''),
});

export const platformSettingsSchema = z.object({
  site_name: z.string().trim().min(1).max(80).optional(),
  support_phone: z.string().trim().max(40).optional(),
  support_email: z.string().trim().email().or(z.literal('')).optional(),
  office_address: z.string().trim().max(300).optional(),
  require_vehicle_review: z.enum(['true', 'false']).optional(),
  allow_public_registration: z.enum(['true', 'false']).optional(),
});

export const vehicleSearchQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  brand: z.string().trim().max(80).optional(),
  model: z.string().trim().max(80).optional(),
  category: vehicleCategorySchema.optional(),
  city: z.string().trim().max(60).optional(),
  bodyCondition: z.string().trim().max(80).optional(),
  minYear: z.coerce.number().int().min(1980).max(2027).optional(),
  maxYear: z.coerce.number().int().min(1980).max(2027).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().positive().optional(),
  maxMileage: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'year_desc', 'mileage_asc']).optional().default('newest'),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});
