import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

// PUBLIC: published products only, with optional discipline and featured filters
router.get("/", async (req, res, next) => {
  try {
    const discipline =
      typeof req.query.discipline === "string"
        ? req.query.discipline.trim().toLowerCase()
        : undefined;

    const featuredOnly = req.query.featured === "true";

    const products = await prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        ...(discipline
          ? { discipline: { slug: discipline } }
          : {}),
        ...(featuredOnly ? { featured: true } : {}),
      },
      include: {
        discipline: true,
        category: true,
        images: { orderBy: { position: "asc" } },
      },
      orderBy: [
        { featured: "desc" },
        { createdAt: "desc" },
      ],
    });

    res.json({ products });
  } catch (error) {
    next(error);
  }
});

// PUBLIC: retrieve one published product
router.get("/:id", async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: {
        id: req.params.id,
        status: "PUBLISHED",
      },
      include: {
        discipline: true,
        category: true,
        images: { orderBy: { position: "asc" } },
      },
    });

    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }

    res.json({ product });
  } catch (error) {
    next(error);
  }
});

export default router;
