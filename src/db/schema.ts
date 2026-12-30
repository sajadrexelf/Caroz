import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
  'ADMIN',
  'DEALERSHIP_OWNER',
  'DEALERSHIP_STAFF',
]);

export const verificationStatusEnum = pgEnum('verification_status', [
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'SUSPENDED',
]);

export const vehicleStatusEnum = pgEnum('vehicle_status', [
  'ACTIVE',
  'INACTIVE',
  'SOLD',
  'PENDING_REVIEW',
]);

export const vehicleCategoryEnum = pgEnum('vehicle_category', [
  'SEDAN',
  'SUV',
  'CROSSOVER',
  'SPORTS',
  'HATCHBACK',
]);

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').notNull().default(''),
    phone: text('phone').notNull().default(''),
    role: userRoleEnum('role').notNull().default('DEALERSHIP_OWNER'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('users_email_idx').on(table.email)],
);

export const dealerships = pgTable(
  'dealerships',
  {
    id: serial('id').primaryKey(),
    ownerId: integer('owner_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    name: text('name').notNull(),
    managerName: text('manager_name').notNull(),
    phone: text('phone').notNull(),
    city: text('city').notNull(),
    address: text('address').notNull().default(''),
    logoUrl: text('logo_url').notNull().default(''),
    description: text('description').notNull().default(''),
    verificationStatus: verificationStatusEnum('verification_status')
      .notNull()
      .default('PENDING'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('dealerships_city_idx').on(table.city),
    index('dealerships_status_idx').on(table.verificationStatus),
  ],
);

export const vehicles = pgTable(
  'vehicles',
  {
    id: serial('id').primaryKey(),
    dealershipId: integer('dealership_id')
      .references(() => dealerships.id, { onDelete: 'cascade' })
      .notNull(),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    trim: text('trim').notNull().default(''),
    category: vehicleCategoryEnum('category').notNull().default('SEDAN'),
    year: integer('year').notNull(),
    mileage: integer('mileage').notNull().default(0),
    color: text('color').notNull(),
    bodyCondition: text('body_condition').notNull(),
    price: bigint('price', { mode: 'number' }),
    priceNegotiable: boolean('price_negotiable').notNull().default(false),
    description: text('description').notNull().default(''),
    status: vehicleStatusEnum('status').notNull().default('ACTIVE'),
    isFeatured: boolean('is_featured').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('vehicles_dealership_idx').on(table.dealershipId),
    index('vehicles_brand_model_idx').on(table.brand, table.model),
    index('vehicles_category_idx').on(table.category),
    index('vehicles_status_idx').on(table.status),
    index('vehicles_year_idx').on(table.year),
    index('vehicles_price_idx').on(table.price),
  ],
);

export const vehicleImages = pgTable(
  'vehicle_images',
  {
    id: serial('id').primaryKey(),
    vehicleId: integer('vehicle_id')
      .references(() => vehicles.id, { onDelete: 'cascade' })
      .notNull(),
    url: text('url').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('vehicle_images_vehicle_idx').on(table.vehicleId)],
);

export const dealershipVerifications = pgTable('dealership_verifications', {
  id: serial('id').primaryKey(),
  dealershipId: integer('dealership_id')
    .references(() => dealerships.id, { onDelete: 'cascade' })
    .notNull(),
  status: verificationStatusEnum('status').notNull(),
  notes: text('notes').notNull().default(''),
  reviewedByUserId: integer('reviewed_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminActivities = pgTable(
  'admin_activities',
  {
    id: serial('id').primaryKey(),
    adminUserId: integer('admin_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: integer('target_id'),
    details: text('details').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('admin_activities_created_idx').on(table.createdAt)],
);

export const platformSettings = pgTable('platform_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const dealerInquiries = pgTable('dealer_inquiries', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, {
    onDelete: 'set null',
  }),
  dealershipId: integer('dealership_id').references(() => dealerships.id, {
    onDelete: 'set null',
  }),
  senderName: text('sender_name').notNull(),
  senderPhone: text('sender_phone').notNull(),
  senderDealership: text('sender_dealership').notNull().default(''),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  dealership: one(dealerships, {
    fields: [users.id],
    references: [dealerships.ownerId],
  }),
  adminActivities: many(adminActivities),
}));

export const dealershipsRelations = relations(dealerships, ({ one, many }) => ({
  owner: one(users, {
    fields: [dealerships.ownerId],
    references: [users.id],
  }),
  vehicles: many(vehicles),
  verifications: many(dealershipVerifications),
  inquiries: many(dealerInquiries),
}));

export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
  dealership: one(dealerships, {
    fields: [vehicles.dealershipId],
    references: [dealerships.id],
  }),
  images: many(vehicleImages),
  inquiries: many(dealerInquiries),
}));

export const vehicleImagesRelations = relations(vehicleImages, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [vehicleImages.vehicleId],
    references: [vehicles.id],
  }),
}));
