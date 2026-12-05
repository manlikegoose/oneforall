
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.use(requireAdmin);

// ADMIN STATUS
router.get("/status", (_req, res) => {
  res.json({
    message: "Administrator access granted.",
    area: "ONEFORALL Admin",
  });
});

// DASHBOARD OVERVIEW
router.get("/overview", async (_req, res, next) => {
  try {
    const [
      totalProducts,
      publishedProducts,
      draftProducts,
      archivedProducts,
      totalCustomers,
      totalOrders,
      totalBookings,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { status: "PUBLISHED" } }),
      prisma.product.count({ where: { status: "DRAFT" } }),
      prisma.product.count({ where: { status: "ARCHIVED" } }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.order.count(),
      prisma.booking.count(),
    ]);

    res.json({
      overview: {
        products: {
          total: totalProducts,
          published: publishedProducts,
          drafts: draftProducts,
          archived: archivedProducts,
        },
        customers: totalCustomers,
        orders: totalOrders,
        bookings: totalBookings,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET DISCIPLINES
router.get("/disciplines", async (_req, res, next) => {
  try {
    const disciplines = await prisma.discipline.findMany({
      orderBy: { name: "asc" },
    });

    res.json({ disciplines });
  } catch (error) {
    next(error);
  }
});

// GET CATEGORIES
router.get("/categories", async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });

    res.json({ categories });
  } catch (error) {
    next(error);
  }
});

export default router;
