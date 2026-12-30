import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminActivities,
  dealerInquiries,
  dealershipVerifications,
  dealerships,
  platformSettings,
  users,
  vehicleImages,
  vehicles,
} from './schema.ts';
import type {
  UserRole,
  VehicleCategory,
  VehicleStatus,
  VerificationStatus,
} from '../utils/format.ts';

function handleDbError(context: string, error: unknown): never {
  console.error(`Database error in ${context}:`, error);
  throw new Error('خطا در ارتباط با پایگاه داده. لطفاً دوباره تلاش کنید.', {
    cause: error,
  });
}

export async function upsertUserByFirebase(
  uid: string,
  email: string,
  fullName: string,
  promoteAdmin: boolean,
) {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      const current = existing[0];
      const nextRole: UserRole = promoteAdmin ? 'ADMIN' : current.role;
      const [updated] = await db
        .update(users)
        .set({
          email: email || current.email,
          fullName: current.fullName || fullName,
          role: nextRole,
          updatedAt: new Date(),
        })
        .where(eq(users.id, current.id))
        .returning();
      return updated;
    }

    const [inserted] = await db
      .insert(users)
      .values({
        uid,
        email,
        fullName,
        role: promoteAdmin ? 'ADMIN' : 'DEALERSHIP_OWNER',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
          ...(promoteAdmin ? { role: 'ADMIN' as const } : {}),
        },
      })
      .returning();
    return inserted;
  } catch (error) {
    handleDbError('upsertUserByFirebase', error);
  }
}

export async function getDealershipByOwnerId(ownerId: number) {
  try {
    const rows = await db
      .select()
      .from(dealerships)
      .where(eq(dealerships.ownerId, ownerId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    handleDbError('getDealershipByOwnerId', error);
  }
}

export async function upsertDealershipForOwner(
  ownerId: number,
  data: {
    name: string;
    managerName: string;
    phone: string;
    city: string;
    address: string;
    logoUrl: string;
    description: string;
  },
) {
  try {
    const existing = await getDealershipByOwnerId(ownerId);
    if (existing) {
      const [updated] = await db
        .update(dealerships)
        .set({
          name: data.name,
          managerName: data.managerName,
          phone: data.phone,
          city: data.city,
          address: data.address,
          logoUrl: data.logoUrl,
          description: data.description,
          updatedAt: new Date(),
        })
        .where(eq(dealerships.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(dealerships)
      .values({
        ownerId,
        name: data.name,
        managerName: data.managerName,
        phone: data.phone,
        city: data.city,
        address: data.address,
        logoUrl: data.logoUrl,
        description: data.description,
        verificationStatus: 'PENDING',
      })
      .returning();
    await db.insert(dealershipVerifications).values({
      dealershipId: created.id,
      status: 'PENDING',
      notes: 'درخواست عضویت اولیه نمایشگاه ثبت شد.',
    });
    return created;
  } catch (error) {
    handleDbError('upsertDealershipForOwner', error);
  }
}

async function attachImagesToVehicles<T extends { id: number }>(rows: T[]) {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const imgs = await db
    .select()
    .from(vehicleImages)
    .where(inArray(vehicleImages.vehicleId, ids))
    .orderBy(asc(vehicleImages.sortOrder), asc(vehicleImages.id));

  const grouped = new Map<number, typeof imgs>();
  for (const img of imgs) {
    const list = grouped.get(img.vehicleId) ?? [];
    list.push(img);
    grouped.set(img.vehicleId, list);
  }

  return rows.map((row) => ({
    ...row,
    images: grouped.get(row.id) ?? [],
  }));
}

export async function getPublicStats() {
  try {
    const [vehicleCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(
        and(
          eq(vehicles.status, 'ACTIVE'),
          eq(dealerships.verificationStatus, 'VERIFIED'),
        ),
      );

    const [dealerCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(dealerships)
      .where(eq(dealerships.verificationStatus, 'VERIFIED'));

    const categoryRows = await db
      .select({
        category: vehicles.category,
        count: sql<number>`count(*)::int`,
      })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(
        and(
          eq(vehicles.status, 'ACTIVE'),
          eq(dealerships.verificationStatus, 'VERIFIED'),
        ),
      )
      .groupBy(vehicles.category);

    const countsByCategory: Record<VehicleCategory, number> = {
      SEDAN: 0,
      SUV: 0,
      CROSSOVER: 0,
      SPORTS: 0,
      HATCHBACK: 0,
    };
    for (const row of categoryRows) {
      countsByCategory[row.category] = row.count;
    }

    return {
      activeVehicles: vehicleCountRow?.count ?? 0,
      verifiedDealerships: dealerCountRow?.count ?? 0,
      categories: countsByCategory,
    };
  } catch (error) {
    handleDbError('getPublicStats', error);
  }
}

export async function getSearchFacets() {
  try {
    const activeRows = await db
      .select({
        brand: vehicles.brand,
        model: vehicles.model,
        year: vehicles.year,
        bodyCondition: vehicles.bodyCondition,
        city: dealerships.city,
      })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(
        and(
          eq(vehicles.status, 'ACTIVE'),
          eq(dealerships.verificationStatus, 'VERIFIED'),
        ),
      );

    const brands = Array.from(new Set(activeRows.map((r) => r.brand))).sort();
    const modelsByBrand: Record<string, string[]> = {};
    for (const brand of brands) {
      modelsByBrand[brand] = Array.from(
        new Set(activeRows.filter((r) => r.brand === brand).map((r) => r.model)),
      ).sort();
    }
    const years = Array.from(new Set(activeRows.map((r) => r.year))).sort((a, b) => b - a);
    const cities = Array.from(new Set(activeRows.map((r) => r.city))).sort();
    const bodyConditions = Array.from(new Set(activeRows.map((r) => r.bodyCondition))).sort();

    return { brands, modelsByBrand, years, cities, bodyConditions };
  } catch (error) {
    handleDbError('getSearchFacets', error);
  }
}

export interface VehicleSearchParams {
  q?: string;
  brand?: string;
  model?: string;
  category?: VehicleCategory;
  city?: string;
  bodyCondition?: string;
  minYear?: number;
  maxYear?: number;
  minPrice?: number;
  maxPrice?: number;
  maxMileage?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc';
  page?: number;
  limit?: number;
}

export async function searchPublicVehicles(params: VehicleSearchParams) {
  try {
    const conditions: SQL[] = [
      eq(vehicles.status, 'ACTIVE'),
      eq(dealerships.verificationStatus, 'VERIFIED'),
    ];

    if (params.q) {
      const pattern = `%${params.q}%`;
      conditions.push(
        or(
          ilike(vehicles.brand, pattern),
          ilike(vehicles.model, pattern),
          ilike(vehicles.trim, pattern),
          ilike(dealerships.name, pattern),
          ilike(dealerships.city, pattern),
        )!,
      );
    }
    if (params.brand) conditions.push(ilike(vehicles.brand, params.brand));
    if (params.model) conditions.push(ilike(vehicles.model, params.model));
    if (params.category) conditions.push(eq(vehicles.category, params.category));
    if (params.city) conditions.push(eq(dealerships.city, params.city));
    if (params.bodyCondition) conditions.push(eq(vehicles.bodyCondition, params.bodyCondition));
    if (typeof params.minYear === 'number') conditions.push(gte(vehicles.year, params.minYear));
    if (typeof params.maxYear === 'number') conditions.push(lte(vehicles.year, params.maxYear));
    if (typeof params.minPrice === 'number') conditions.push(gte(vehicles.price, params.minPrice));
    if (typeof params.maxPrice === 'number') conditions.push(lte(vehicles.price, params.maxPrice));
    if (typeof params.maxMileage === 'number') conditions.push(lte(vehicles.mileage, params.maxMileage));

    const whereClause = and(...conditions);

    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(whereClause);

    const total = countRow?.count ?? 0;
    const limit = params.limit ?? 12;
    const page = params.page ?? 1;
    const offset = (page - 1) * limit;

    let orderClause = desc(vehicles.updatedAt);
    if (params.sort === 'price_asc') orderClause = asc(vehicles.price);
    else if (params.sort === 'price_desc') orderClause = desc(vehicles.price);
    else if (params.sort === 'year_desc') orderClause = desc(vehicles.year);
    else if (params.sort === 'mileage_asc') orderClause = asc(vehicles.mileage);

    const rows = await db
      .select({
        id: vehicles.id,
        dealershipId: vehicles.dealershipId,
        brand: vehicles.brand,
        model: vehicles.model,
        trim: vehicles.trim,
        category: vehicles.category,
        year: vehicles.year,
        mileage: vehicles.mileage,
        color: vehicles.color,
        bodyCondition: vehicles.bodyCondition,
        price: vehicles.price,
        priceNegotiable: vehicles.priceNegotiable,
        description: vehicles.description,
        status: vehicles.status,
        isFeatured: vehicles.isFeatured,
        createdAt: vehicles.createdAt,
        updatedAt: vehicles.updatedAt,
        dealershipName: dealerships.name,
        dealershipCity: dealerships.city,
        dealershipPhone: dealerships.phone,
        dealershipVerificationStatus: dealerships.verificationStatus,
      })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(whereClause)
      .orderBy(orderClause, desc(vehicles.id))
      .limit(limit)
      .offset(offset);

    const items = await attachImagesToVehicles(rows);
    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  } catch (error) {
    handleDbError('searchPublicVehicles', error);
  }
}

export async function getPublicVehicleById(vehicleId: number) {
  try {
    const rows = await db
      .select({
        id: vehicles.id,
        dealershipId: vehicles.dealershipId,
        brand: vehicles.brand,
        model: vehicles.model,
        trim: vehicles.trim,
        category: vehicles.category,
        year: vehicles.year,
        mileage: vehicles.mileage,
        color: vehicles.color,
        bodyCondition: vehicles.bodyCondition,
        price: vehicles.price,
        priceNegotiable: vehicles.priceNegotiable,
        description: vehicles.description,
        status: vehicles.status,
        isFeatured: vehicles.isFeatured,
        createdAt: vehicles.createdAt,
        updatedAt: vehicles.updatedAt,
        dealershipName: dealerships.name,
        dealershipManagerName: dealerships.managerName,
        dealershipCity: dealerships.city,
        dealershipAddress: dealerships.address,
        dealershipPhone: dealerships.phone,
        dealershipLogoUrl: dealerships.logoUrl,
        dealershipVerificationStatus: dealerships.verificationStatus,
      })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(eq(vehicles.id, vehicleId))
      .limit(1);

    if (rows.length === 0) return null;
    const withImages = await attachImagesToVehicles(rows);
    return withImages[0];
  } catch (error) {
    handleDbError('getPublicVehicleById', error);
  }
}

export async function listPublicDealerships(city?: string, q?: string) {
  try {
    const conditions: SQL[] = [eq(dealerships.verificationStatus, 'VERIFIED')];
    if (city) conditions.push(eq(dealerships.city, city));
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(ilike(dealerships.name, pattern), ilike(dealerships.city, pattern), ilike(dealerships.address, pattern))!,
      );
    }

    const rows = await db
      .select({
        id: dealerships.id,
        name: dealerships.name,
        managerName: dealerships.managerName,
        phone: dealerships.phone,
        city: dealerships.city,
        address: dealerships.address,
        logoUrl: dealerships.logoUrl,
        description: dealerships.description,
        verificationStatus: dealerships.verificationStatus,
        createdAt: dealerships.createdAt,
        activeVehicleCount: sql<number>`coalesce((
          SELECT count(*)::int FROM vehicles v
          WHERE v.dealership_id = ${dealerships.id} AND v.status = 'ACTIVE'
        ), 0)`,
      })
      .from(dealerships)
      .where(and(...conditions))
      .orderBy(desc(dealerships.createdAt));

    return rows;
  } catch (error) {
    handleDbError('listPublicDealerships', error);
  }
}

export async function getPublicDealershipById(dealershipId: number) {
  try {
    const rows = await db
      .select({
        id: dealerships.id,
        name: dealerships.name,
        managerName: dealerships.managerName,
        phone: dealerships.phone,
        city: dealerships.city,
        address: dealerships.address,
        logoUrl: dealerships.logoUrl,
        description: dealerships.description,
        verificationStatus: dealerships.verificationStatus,
        createdAt: dealerships.createdAt,
      })
      .from(dealerships)
      .where(eq(dealerships.id, dealershipId))
      .limit(1);

    if (rows.length === 0) return null;

    const inventoryRows = await db
      .select({
        id: vehicles.id,
        dealershipId: vehicles.dealershipId,
        brand: vehicles.brand,
        model: vehicles.model,
        trim: vehicles.trim,
        category: vehicles.category,
        year: vehicles.year,
        mileage: vehicles.mileage,
        color: vehicles.color,
        bodyCondition: vehicles.bodyCondition,
        price: vehicles.price,
        priceNegotiable: vehicles.priceNegotiable,
        description: vehicles.description,
        status: vehicles.status,
        isFeatured: vehicles.isFeatured,
        createdAt: vehicles.createdAt,
        updatedAt: vehicles.updatedAt,
        dealershipName: dealerships.name,
        dealershipCity: dealerships.city,
        dealershipPhone: dealerships.phone,
        dealershipVerificationStatus: dealerships.verificationStatus,
      })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(and(eq(vehicles.dealershipId, dealershipId), eq(vehicles.status, 'ACTIVE')))
      .orderBy(desc(vehicles.updatedAt));

    const inventory = await attachImagesToVehicles(inventoryRows);
    return { dealership: rows[0], vehicles: inventory };
  } catch (error) {
    handleDbError('getPublicDealershipById', error);
  }
}

export async function getDashboardOverview(dealershipId: number) {
  try {
    const allRows = await db
      .select({
        status: vehicles.status,
      })
      .from(vehicles)
      .where(eq(vehicles.dealershipId, dealershipId));

    const stats = {
      total: allRows.length,
      active: allRows.filter((r) => r.status === 'ACTIVE').length,
      inactive: allRows.filter((r) => r.status === 'INACTIVE').length,
      sold: allRows.filter((r) => r.status === 'SOLD').length,
      pendingReview: allRows.filter((r) => r.status === 'PENDING_REVIEW').length,
    };

    const recentRows = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.dealershipId, dealershipId))
      .orderBy(desc(vehicles.createdAt))
      .limit(5);

    const recentVehicles = await attachImagesToVehicles(recentRows);
    return { stats, recentVehicles };
  } catch (error) {
    handleDbError('getDashboardOverview', error);
  }
}

export async function listDealershipVehicles(dealershipId: number, status?: VehicleStatus) {
  try {
    const conditions: SQL[] = [eq(vehicles.dealershipId, dealershipId)];
    if (status) conditions.push(eq(vehicles.status, status));
    const rows = await db
      .select()
      .from(vehicles)
      .where(and(...conditions))
      .orderBy(desc(vehicles.updatedAt));
    return attachImagesToVehicles(rows);
  } catch (error) {
    handleDbError('listDealershipVehicles', error);
  }
}

export async function createVehicleForDealership(
  dealershipId: number,
  input: {
    brand: string;
    model: string;
    trim: string;
    category: VehicleCategory;
    year: number;
    mileage: number;
    color: string;
    bodyCondition: string;
    price: number | null;
    priceNegotiable: boolean;
    description: string;
    status: VehicleStatus;
    images: string[];
  },
) {
  try {
    const [reviewSetting] = await db
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.key, 'require_vehicle_review'))
      .limit(1);

    const requiresReview = reviewSetting?.value === 'true';
    const finalStatus: VehicleStatus =
      requiresReview && input.status === 'ACTIVE' ? 'PENDING_REVIEW' : input.status;

    const [created] = await db
      .insert(vehicles)
      .values({
        dealershipId,
        brand: input.brand,
        model: input.model,
        trim: input.trim,
        category: input.category,
        year: input.year,
        mileage: input.mileage,
        color: input.color,
        bodyCondition: input.bodyCondition,
        price: input.priceNegotiable ? null : input.price,
        priceNegotiable: input.priceNegotiable,
        description: input.description,
        status: finalStatus,
      })
      .returning();

    if (input.images.length > 0) {
      await db.insert(vehicleImages).values(
        input.images.map((url, idx) => ({
          vehicleId: created.id,
          url,
          sortOrder: idx,
          isPrimary: idx === 0,
        })),
      );
    }

    const [full] = await attachImagesToVehicles([created]);
    return full;
  } catch (error) {
    handleDbError('createVehicleForDealership', error);
  }
}

export async function updateVehicleOwnedByDealership(
  vehicleId: number,
  dealershipId: number,
  patch: Partial<{
    brand: string;
    model: string;
    trim: string;
    category: VehicleCategory;
    year: number;
    mileage: number;
    color: string;
    bodyCondition: string;
    price: number | null;
    priceNegotiable: boolean;
    description: string;
    status: VehicleStatus;
    images: string[];
  }>,
) {
  try {
    const existing = await db
      .select()
      .from(vehicles)
      .where(and(eq(vehicles.id, vehicleId), eq(vehicles.dealershipId, dealershipId)))
      .limit(1);

    if (existing.length === 0) return null;

    const { images, ...vehicleFields } = patch;
    const [updated] = await db
      .update(vehicles)
      .set({
        ...vehicleFields,
        ...(patch.priceNegotiable === true ? { price: null } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(vehicles.id, vehicleId), eq(vehicles.dealershipId, dealershipId)))
      .returning();

    if (images !== undefined) {
      await db.delete(vehicleImages).where(eq(vehicleImages.vehicleId, vehicleId));
      if (images.length > 0) {
        await db.insert(vehicleImages).values(
          images.map((url, idx) => ({
            vehicleId,
            url,
            sortOrder: idx,
            isPrimary: idx === 0,
          })),
        );
      }
    }

    const [full] = await attachImagesToVehicles([updated]);
    return full;
  } catch (error) {
    handleDbError('updateVehicleOwnedByDealership', error);
  }
}

export async function deleteVehicleOwnedByDealership(vehicleId: number, dealershipId: number) {
  try {
    const [deleted] = await db
      .delete(vehicles)
      .where(and(eq(vehicles.id, vehicleId), eq(vehicles.dealershipId, dealershipId)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    handleDbError('deleteVehicleOwnedByDealership', error);
  }
}

export async function createInquiry(input: {
  vehicleId: number | null;
  dealershipId: number | null;
  senderName: string;
  senderPhone: string;
  senderDealership: string;
  message: string;
}) {
  try {
    const [created] = await db.insert(dealerInquiries).values(input).returning();
    return created;
  } catch (error) {
    handleDbError('createInquiry', error);
  }
}

export async function logAdminActivity(
  adminUserId: number,
  action: string,
  targetType: string,
  targetId: number | null,
  details: string,
) {
  try {
    await db.insert(adminActivities).values({
      adminUserId,
      action,
      targetType,
      targetId,
      details,
    });
  } catch (error) {
    console.error('Failed to log admin activity:', error);
  }
}

export async function getAdminOverview() {
  try {
    const [usersCount] = await db.select({ count: sql<number>`count(*)::int` }).from(users);
    const [dealersCount] = await db.select({ count: sql<number>`count(*)::int` }).from(dealerships);
    const [pendingDealers] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(dealerships)
      .where(eq(dealerships.verificationStatus, 'PENDING'));
    const [vehiclesCount] = await db.select({ count: sql<number>`count(*)::int` }).from(vehicles);
    const [activeVehicles] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(vehicles)
      .where(eq(vehicles.status, 'ACTIVE'));
    const [inquiriesCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(dealerInquiries);

    const recentActivities = await db
      .select({
        id: adminActivities.id,
        action: adminActivities.action,
        targetType: adminActivities.targetType,
        targetId: adminActivities.targetId,
        details: adminActivities.details,
        createdAt: adminActivities.createdAt,
        adminEmail: users.email,
      })
      .from(adminActivities)
      .leftJoin(users, eq(adminActivities.adminUserId, users.id))
      .orderBy(desc(adminActivities.createdAt))
      .limit(12);

    return {
      stats: {
        users: usersCount?.count ?? 0,
        dealerships: dealersCount?.count ?? 0,
        pendingDealerships: pendingDealers?.count ?? 0,
        vehicles: vehiclesCount?.count ?? 0,
        activeVehicles: activeVehicles?.count ?? 0,
        inquiries: inquiriesCount?.count ?? 0,
      },
      recentActivities,
    };
  } catch (error) {
    handleDbError('getAdminOverview', error);
  }
}

export async function adminListUsers() {
  try {
    return await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        dealershipName: dealerships.name,
      })
      .from(users)
      .leftJoin(dealerships, eq(users.id, dealerships.ownerId))
      .orderBy(desc(users.createdAt));
  } catch (error) {
    handleDbError('adminListUsers', error);
  }
}

export async function adminUpdateUserRole(userId: number, role: UserRole) {
  try {
    const [updated] = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated ?? null;
  } catch (error) {
    handleDbError('adminUpdateUserRole', error);
  }
}

export async function adminUpdateUserActive(userId: number, isActive: boolean) {
  try {
    const [updated] = await db
      .update(users)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated ?? null;
  } catch (error) {
    handleDbError('adminUpdateUserActive', error);
  }
}

export async function adminListDealerships(status?: VerificationStatus) {
  try {
    const rows = await db
      .select({
        id: dealerships.id,
        ownerId: dealerships.ownerId,
        name: dealerships.name,
        managerName: dealerships.managerName,
        phone: dealerships.phone,
        city: dealerships.city,
        address: dealerships.address,
        verificationStatus: dealerships.verificationStatus,
        createdAt: dealerships.createdAt,
        ownerEmail: users.email,
        vehicleCount: sql<number>`coalesce((
          SELECT count(*)::int FROM vehicles v WHERE v.dealership_id = ${dealerships.id}
        ), 0)`,
      })
      .from(dealerships)
      .innerJoin(users, eq(dealerships.ownerId, users.id))
      .where(status ? eq(dealerships.verificationStatus, status) : undefined)
      .orderBy(desc(dealerships.createdAt));
    return rows;
  } catch (error) {
    handleDbError('adminListDealerships', error);
  }
}

export async function adminVerifyDealership(
  dealershipId: number,
  status: VerificationStatus,
  notes: string,
  adminUserId: number,
) {
  try {
    const [updated] = await db
      .update(dealerships)
      .set({ verificationStatus: status, updatedAt: new Date() })
      .where(eq(dealerships.id, dealershipId))
      .returning();
    if (!updated) return null;

    await db.insert(dealershipVerifications).values({
      dealershipId,
      status,
      notes,
      reviewedByUserId: adminUserId,
    });
    return updated;
  } catch (error) {
    handleDbError('adminVerifyDealership', error);
  }
}

export async function adminListVehicles(status?: VehicleStatus) {
  try {
    const rows = await db
      .select({
        id: vehicles.id,
        dealershipId: vehicles.dealershipId,
        brand: vehicles.brand,
        model: vehicles.model,
        trim: vehicles.trim,
        category: vehicles.category,
        year: vehicles.year,
        mileage: vehicles.mileage,
        color: vehicles.color,
        bodyCondition: vehicles.bodyCondition,
        price: vehicles.price,
        priceNegotiable: vehicles.priceNegotiable,
        status: vehicles.status,
        createdAt: vehicles.createdAt,
        updatedAt: vehicles.updatedAt,
        dealershipName: dealerships.name,
        dealershipCity: dealerships.city,
      })
      .from(vehicles)
      .innerJoin(dealerships, eq(vehicles.dealershipId, dealerships.id))
      .where(status ? eq(vehicles.status, status) : undefined)
      .orderBy(desc(vehicles.updatedAt));
    return attachImagesToVehicles(rows);
  } catch (error) {
    handleDbError('adminListVehicles', error);
  }
}

export async function adminUpdateVehicleStatus(vehicleId: number, status: VehicleStatus) {
  try {
    const [updated] = await db
      .update(vehicles)
      .set({ status, updatedAt: new Date() })
      .where(eq(vehicles.id, vehicleId))
      .returning();
    return updated ?? null;
  } catch (error) {
    handleDbError('adminUpdateVehicleStatus', error);
  }
}

export async function adminDeleteVehicle(vehicleId: number) {
  try {
    const [deleted] = await db.delete(vehicles).where(eq(vehicles.id, vehicleId)).returning();
    return deleted ?? null;
  } catch (error) {
    handleDbError('adminDeleteVehicle', error);
  }
}

export async function adminListInquiries() {
  try {
    return await db
      .select({
        id: dealerInquiries.id,
        vehicleId: dealerInquiries.vehicleId,
        dealershipId: dealerInquiries.dealershipId,
        senderName: dealerInquiries.senderName,
        senderPhone: dealerInquiries.senderPhone,
        senderDealership: dealerInquiries.senderDealership,
        message: dealerInquiries.message,
        createdAt: dealerInquiries.createdAt,
        dealershipName: dealerships.name,
        vehicleLabel: sql<string>`case when ${vehicles.id} is not null then ${vehicles.brand} || ' ' || ${vehicles.model} else null end`,
      })
      .from(dealerInquiries)
      .leftJoin(dealerships, eq(dealerInquiries.dealershipId, dealerships.id))
      .leftJoin(vehicles, eq(dealerInquiries.vehicleId, vehicles.id))
      .orderBy(desc(dealerInquiries.createdAt))
      .limit(100);
  } catch (error) {
    handleDbError('adminListInquiries', error);
  }
}

export async function getAllSettings(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(platformSettings);
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map;
  } catch (error) {
    handleDbError('getAllSettings', error);
  }
}

export async function updateSettings(updates: Record<string, string>) {
  try {
    for (const [key, value] of Object.entries(updates)) {
      await db
        .insert(platformSettings)
        .values({ key, value, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: platformSettings.key,
          set: { value, updatedAt: new Date() },
        });
    }
    return getAllSettings();
  } catch (error) {
    handleDbError('updateSettings', error);
  }
}
