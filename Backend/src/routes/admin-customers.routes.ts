
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(requireAdmin);

router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();

    const customers = await prisma.user.findMany({
      where: {
        role: "CUSTOMER",
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        _count: {
          select: {
            orders: true,
            bookings: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ customers });
  } catch (error) {
    next(error);
  }
});

export default router;
