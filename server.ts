import express from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { fileURLToPath } from 'node:url';
import {
  adminDeleteVehicle,
  adminListDealerships,
  adminListInquiries,
  adminListUsers,
  adminListVehicles,
  adminUpdateUserActive,
  adminUpdateUserRole,
  adminUpdateVehicleStatus,
  adminVerifyDealership,
  createInquiry,
  createVehicleForDealership,
  deleteVehicleOwnedByDealership,
  getAdminOverview,
  getAllSettings,
  getDashboardOverview,
  getDealershipByOwnerId,
  getPublicDealershipById,
  getPublicStats,
  getPublicVehicleById,
  getSearchFacets,
  listDealershipVehicles,
  listPublicDealerships,
  logAdminActivity,
  searchPublicVehicles,
  updateSettings,
  updateVehicleOwnedByDealership,
  upsertDealershipForOwner,
} from './src/db/queries.ts';
import { requireAuth, requireRole, type AuthRequest } from './src/middleware/auth.ts';
import {
  dealershipUpsertSchema,
  inquiryCreateSchema,
  platformSettingsSchema,
  userRoleSchema,
  vehicleCreateSchema,
  vehicleSearchQuerySchema,
  vehicleStatusSchema,
  vehicleUpdateSchema,
  verificationActionSchema,
  verificationStatusSchema,
} from './src/lib/validation.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

const uploadsDir = path.resolve(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// Lightweight per-IP rate limiter for write/upload routes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip ?? 'unknown'}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

// Validate image magic bytes (JPEG, PNG, WEBP)
function detectImageExtension(buffer: Buffer): '.jpg' | '.png' | '.webp' | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return '.jpg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return '.png';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!allowed.has(file.mimetype)) {
      cb(new Error('فقط فرمت‌های تصویری JPG، PNG و WEBP مجاز هستند.'));
      return;
    }
    cb(null, true);
  },
});

function parsePositiveId(raw: string): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Serve uploaded vehicle images safely
  app.use(
    '/uploads',
    express.static(uploadsDir, {
      dotfiles: 'ignore',
      index: false,
      maxAge: '7d',
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'caroz' });
  });

  // Public settings (non-sensitive contact details only)
  app.get('/api/settings/public', async (_req, res) => {
    try {
      const settings = await getAllSettings();
      res.json({
        site_name: settings['site_name'] ?? 'caroz',
        support_phone: settings['support_phone'] ?? '021-88990044',
        support_email: settings['support_email'] ?? 'support@caroz.ir',
        office_address: settings['office_address'] ?? '',
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت تنظیمات' });
    }
  });

  // Public stats
  app.get('/api/stats/public', async (_req, res) => {
    try {
      const stats = await getPublicStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت آمار' });
    }
  });

  // Public search facets
  app.get('/api/vehicles/facets', async (_req, res) => {
    try {
      const facets = await getSearchFacets();
      res.json(facets);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت فیلترها' });
    }
  });

  // Public vehicle search
  app.get('/api/vehicles', async (req, res) => {
    const parsed = vehicleSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'پارامترهای جستجو نامعتبر هستند.', details: parsed.error.flatten() });
      return;
    }
    try {
      const result = await searchPublicVehicles(parsed.data);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در جستجوی خودروها' });
    }
  });

  // Public vehicle detail
  app.get('/api/vehicles/:id', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه خودرو نامعتبر است.' });
      return;
    }
    try {
      const vehicle = await getPublicVehicleById(id);
      if (!vehicle) {
        res.status(404).json({ error: 'خودروی مورد نظر یافت نشد.' });
        return;
      }
      res.json(vehicle);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت اطلاعات خودرو' });
    }
  });

  // Public dealerships directory
  app.get('/api/dealerships', async (req, res) => {
    try {
      const city = typeof req.query['city'] === 'string' && req.query['city'].trim() ? req.query['city'].trim() : undefined;
      const q = typeof req.query['q'] === 'string' && req.query['q'].trim() ? req.query['q'].trim() : undefined;
      const list = await listPublicDealerships(city, q);
      res.json({ items: list });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت لیست نمایشگاه‌ها' });
    }
  });

  // Public dealership profile
  app.get('/api/dealerships/:id', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه نمایشگاه نامعتبر است.' });
      return;
    }
    try {
      const data = await getPublicDealershipById(id);
      if (!data) {
        res.status(404).json({ error: 'نمایشگاه مورد نظر یافت نشد.' });
        return;
      }
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت اطلاعات نمایشگاه' });
    }
  });

  // Public inquiry / contact form
  app.post('/api/inquiries', rateLimit(15, 60_000), async (req, res) => {
    const parsed = inquiryCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات واردشده نامعتبر است.' });
      return;
    }
    try {
      const created = await createInquiry({
        vehicleId: parsed.data.vehicleId ?? null,
        dealershipId: parsed.data.dealershipId ?? null,
        senderName: parsed.data.senderName,
        senderPhone: parsed.data.senderPhone,
        senderDealership: parsed.data.senderDealership ?? '',
        message: parsed.data.message,
      });
      res.status(201).json(created);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در ثبت پیام' });
    }
  });

  // Authenticated profile
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const dealership = await getDealershipByOwnerId(user.id);
      res.json({ user, dealership });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت اطلاعات حساب' });
    }
  });

  app.post('/api/me/dealership', requireAuth, async (req: AuthRequest, res) => {
    const parsed = dealershipUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات نمایشگاه نامعتبر است.' });
      return;
    }
    try {
      const dealership = await upsertDealershipForOwner(req.dbUser!.id, parsed.data);
      res.json({ dealership });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در ذخیره اطلاعات نمایشگاه' });
    }
  });

  // Authenticated upload endpoint
  app.post('/api/uploads', requireAuth, rateLimit(30, 60_000), (req: AuthRequest, res) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'خطا در آپلود تصویر' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'فایلی انتخاب نشده است.' });
        return;
      }
      const ext = detectImageExtension(req.file.buffer);
      if (!ext) {
        res.status(400).json({ error: 'فرمت واقعی فایل تصویر معتبر نیست.' });
        return;
      }
      const fileName = `${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(uploadsDir, fileName);
      if (!targetPath.startsWith(uploadsDir + path.sep)) {
        res.status(400).json({ error: 'مسیر فایل نامعتبر است.' });
        return;
      }
      fs.writeFile(targetPath, req.file.buffer, (writeErr) => {
        if (writeErr) {
          console.error('Failed saving upload:', writeErr);
          res.status(500).json({ error: 'ذخیره تصویر با خطا مواجه شد.' });
          return;
        }
        res.status(201).json({ url: `/uploads/${fileName}` });
      });
    });
  });

  // Dealership Dashboard Overview
  app.get('/api/dashboard/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dealership = await getDealershipByOwnerId(req.dbUser!.id);
      if (!dealership) {
        res.json({
          dealership: null,
          stats: { total: 0, active: 0, inactive: 0, sold: 0, pendingReview: 0 },
          recentVehicles: [],
        });
        return;
      }
      const overview = await getDashboardOverview(dealership.id);
      res.json({ dealership, ...overview });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت آمار داشبورد' });
    }
  });

  // Dealership Inventory CRUD
  app.get('/api/dashboard/vehicles', requireAuth, async (req: AuthRequest, res) => {
    try {
      const dealership = await getDealershipByOwnerId(req.dbUser!.id);
      if (!dealership) {
        res.json({ items: [] });
        return;
      }
      const statusRaw = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
      const statusParsed = statusRaw ? vehicleStatusSchema.safeParse(statusRaw) : null;
      if (statusParsed && !statusParsed.success) {
        res.status(400).json({ error: 'وضعیت خودرو نامعتبر است.' });
        return;
      }
      const items = await listDealershipVehicles(
        dealership.id,
        statusParsed?.success ? statusParsed.data : undefined,
      );
      res.json({ items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت موجودی' });
    }
  });

  app.post('/api/dashboard/vehicles', requireAuth, rateLimit(20, 60_000), async (req: AuthRequest, res) => {
    const parsed = vehicleCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات خودرو نامعتبر است.' });
      return;
    }
    try {
      const dealership = await getDealershipByOwnerId(req.dbUser!.id);
      if (!dealership) {
        res.status(400).json({ error: 'ابتدا پروفایل نمایشگاه خود را تکمیل کنید.' });
        return;
      }
      if (dealership.verificationStatus === 'SUSPENDED') {
        res.status(403).json({ error: 'حساب نمایشگاه شما تعلیق شده است.' });
        return;
      }
      const created = await createVehicleForDealership(dealership.id, {
        ...parsed.data,
        price: parsed.data.priceNegotiable ? null : (parsed.data.price ?? null),
      });
      res.status(201).json(created);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در ثبت خودرو' });
    }
  });

  app.put('/api/dashboard/vehicles/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه خودرو نامعتبر است.' });
      return;
    }
    const parsed = vehicleUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات ارسالی نامعتبر است.' });
      return;
    }
    try {
      const dealership = await getDealershipByOwnerId(req.dbUser!.id);
      if (!dealership) {
        res.status(403).json({ error: 'نمایشگاه ثبت نشده است.' });
        return;
      }
      const updated = await updateVehicleOwnedByDealership(id, dealership.id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'خودرو یافت نشد یا متعلق به نمایشگاه شما نیست.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در ویرایش خودرو' });
    }
  });

  app.patch('/api/dashboard/vehicles/:id/status', requireAuth, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه خودرو نامعتبر است.' });
      return;
    }
    const parsed = vehicleStatusSchema.safeParse(req.body?.status);
    if (!parsed.success) {
      res.status(400).json({ error: 'وضعیت انتخاب‌شده نامعتبر است.' });
      return;
    }
    try {
      const dealership = await getDealershipByOwnerId(req.dbUser!.id);
      if (!dealership) {
        res.status(403).json({ error: 'نمایشگاه ثبت نشده است.' });
        return;
      }
      const updated = await updateVehicleOwnedByDealership(id, dealership.id, { status: parsed.data });
      if (!updated) {
        res.status(404).json({ error: 'خودرو یافت نشد یا متعلق به نمایشگاه شما نیست.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در تغییر وضعیت خودرو' });
    }
  });

  app.delete('/api/dashboard/vehicles/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه خودرو نامعتبر است.' });
      return;
    }
    try {
      const dealership = await getDealershipByOwnerId(req.dbUser!.id);
      if (!dealership) {
        res.status(403).json({ error: 'نمایشگاه ثبت نشده است.' });
        return;
      }
      const deleted = await deleteVehicleOwnedByDealership(id, dealership.id);
      if (!deleted) {
        res.status(404).json({ error: 'خودرو یافت نشد یا متعلق به نمایشگاه شما نیست.' });
        return;
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در حذف خودرو' });
    }
  });

  // Admin Routes
  const adminGuard = [requireAuth, requireRole(['ADMIN'])];

  app.get('/api/admin/overview', ...adminGuard, async (_req, res) => {
    try {
      const data = await getAdminOverview();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت آمار مدیریت' });
    }
  });

  app.get('/api/admin/users', ...adminGuard, async (_req, res) => {
    try {
      const items = await adminListUsers();
      res.json({ items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت کاربران' });
    }
  });

  app.patch('/api/admin/users/:id/role', ...adminGuard, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه کاربر نامعتبر است.' });
      return;
    }
    const parsed = userRoleSchema.safeParse(req.body?.role);
    if (!parsed.success) {
      res.status(400).json({ error: 'نقش انتخاب‌شده نامعتبر است.' });
      return;
    }
    try {
      const updated = await adminUpdateUserRole(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'کاربر یافت نشد.' });
        return;
      }
      await logAdminActivity(req.dbUser!.id, 'USER_ROLE_UPDATED', 'USER', id, `تغییر نقش به ${parsed.data}`);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در تغییر نقش کاربر' });
    }
  });

  app.patch('/api/admin/users/:id/status', ...adminGuard, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه کاربر نامعتبر است.' });
      return;
    }
    if (typeof req.body?.isActive !== 'boolean') {
      res.status(400).json({ error: 'وضعیت فعال‌بودن نامعتبر است.' });
      return;
    }
    try {
      const updated = await adminUpdateUserActive(id, req.body.isActive);
      if (!updated) {
        res.status(404).json({ error: 'کاربر یافت نشد.' });
        return;
      }
      await logAdminActivity(
        req.dbUser!.id,
        req.body.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
        'USER',
        id,
        req.body.isActive ? 'فعال‌سازی حساب کاربر' : 'غیرفعال‌سازی حساب کاربر',
      );
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در تغییر وضعیت کاربر' });
    }
  });

  app.get('/api/admin/dealerships', ...adminGuard, async (req, res) => {
    try {
      const rawStatus = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
      const statusParsed = rawStatus ? verificationStatusSchema.safeParse(rawStatus) : null;
      const items = await adminListDealerships(statusParsed?.success ? statusParsed.data : undefined);
      res.json({ items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت نمایشگاه‌ها' });
    }
  });

  app.patch('/api/admin/dealerships/:id/verify', ...adminGuard, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه نمایشگاه نامعتبر است.' });
      return;
    }
    const parsed = verificationActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'وضعیت بررسی نامعتبر است.' });
      return;
    }
    try {
      const updated = await adminVerifyDealership(id, parsed.data.status, parsed.data.notes, req.dbUser!.id);
      if (!updated) {
        res.status(404).json({ error: 'نمایشگاه یافت نشد.' });
        return;
      }
      await logAdminActivity(
        req.dbUser!.id,
        `DEALERSHIP_${parsed.data.status}`,
        'DEALERSHIP',
        id,
        `${updated.name} — ${parsed.data.notes || parsed.data.status}`,
      );
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در به‌روزرسانی وضعیت نمایشگاه' });
    }
  });

  app.get('/api/admin/vehicles', ...adminGuard, async (req, res) => {
    try {
      const rawStatus = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
      const statusParsed = rawStatus ? vehicleStatusSchema.safeParse(rawStatus) : null;
      const items = await adminListVehicles(statusParsed?.success ? statusParsed.data : undefined);
      res.json({ items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت خودروها' });
    }
  });

  app.patch('/api/admin/vehicles/:id/status', ...adminGuard, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه خودرو نامعتبر است.' });
      return;
    }
    const parsed = vehicleStatusSchema.safeParse(req.body?.status);
    if (!parsed.success) {
      res.status(400).json({ error: 'وضعیت آگهی نامعتبر است.' });
      return;
    }
    try {
      const updated = await adminUpdateVehicleStatus(id, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'خودرو یافت نشد.' });
        return;
      }
      await logAdminActivity(
        req.dbUser!.id,
        `VEHICLE_${parsed.data}`,
        'VEHICLE',
        id,
        `تغییر وضعیت ${updated.brand} ${updated.model} به ${parsed.data}`,
      );
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در تغییر وضعیت آگهی' });
    }
  });

  app.delete('/api/admin/vehicles/:id', ...adminGuard, async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'شناسه خودرو نامعتبر است.' });
      return;
    }
    try {
      const deleted = await adminDeleteVehicle(id);
      if (!deleted) {
        res.status(404).json({ error: 'خودرو یافت نشد.' });
        return;
      }
      await logAdminActivity(
        req.dbUser!.id,
        'VEHICLE_DELETED',
        'VEHICLE',
        id,
        `حذف آگهی ${deleted.brand} ${deleted.model}`,
      );
      res.json({ deletedId: deleted.id });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در حذف آگهی' });
    }
  });

  app.get('/api/admin/inquiries', ...adminGuard, async (_req, res) => {
    try {
      const items = await adminListInquiries();
      res.json({ items });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت پیام‌ها' });
    }
  });

  app.get('/api/admin/settings', ...adminGuard, async (_req, res) => {
    try {
      const settings = await getAllSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در دریافت تنظیمات' });
    }
  });

  app.put('/api/admin/settings', ...adminGuard, async (req: AuthRequest, res) => {
    const parsed = platformSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'مقادیر تنظیمات نامعتبر است.' });
      return;
    }
    try {
      const cleanUpdates: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed.data)) {
        if (typeof value === 'string') cleanUpdates[key] = value;
      }
      const settings = await updateSettings(cleanUpdates);
      await logAdminActivity(req.dbUser!.id, 'SETTINGS_UPDATED', 'SYSTEM', null, 'به‌روزرسانی تنظیمات پلتفرم');
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'خطا در ذخیره تنظیمات' });
    }
  });

  // Frontend serving
  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use('/src/assets', express.static(path.resolve(distDir, 'src/assets')));
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'مسیر API یافت نشد.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: ['.run.app', 'localhost', '127.0.0.1', '0.0.0.0'],
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`caroz server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start caroz server:', err);
  process.exit(1);
});
