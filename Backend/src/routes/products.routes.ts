
import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireAdmin } from "../middleware/auth.js";


const router = Router();

router.use(requireAdmin);

// GET ALL PRODUCTS
router.get("/", async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      include: {
        discipline: true,
        category: true,
        images: {
          orderBy: { position: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ products });
  } catch (error) {
    next(error);
  }
});

// GET ONE PRODUCT — used by the Edit page
router.get("/:id", async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        discipline: true,
        category: true,
        images: {
          orderBy: { position: "asc" },
        },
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

// CREATE PRODUCT
router.post("/", async (req, res, next) => {
  try {
    const {
      name,
      slug,
      description,
      price,
      stock,
      disciplineId,
      categoryId,
      featured,
      status,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof slug !== "string" ||
      !slug.trim() ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      res.status(400).json({ message: "Name, slug and description are required." });
      return;
    }

    const parsedPrice = Number(price);
    const parsedStock = Number(stock ?? 0);

    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !Number.isSafeInteger(parsedStock) ||
      parsedStock < 0
    ) {
      res.status(400).json({ message: "Invalid price or stock." });
      return;
    }

    if (typeof disciplineId !== "string") {
      res.status(400).json({ message: "A valid discipline is required." });
      return;
    }

    const validStatuses = ["DRAFT", "PUBLISHED", "ARCHIVED"];

    if (status !== undefined && !validStatuses.includes(status)) {
      res.status(400).json({ message: "Invalid product status." });
      return;
    }

    if (featured !== undefined && typeof featured !== "boolean") {
      res.status(400).json({ message: "Featured must be true or false." });
      return;
    }

    const discipline = await prisma.discipline.findUnique({
      where: { id: disciplineId },
    });

    if (!discipline) {
      res.status(400).json({ message: "Discipline not found." });
      return;
    }

    if (categoryId !== undefined && categoryId !== null && typeof categoryId !== "string") {
      res.status(400).json({ message: "Invalid category." });
      return;
    }

    if (categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: categoryId,
          disciplineId,
        },
      });

      if (!category) {
        res.status(400).json({ message: "Category does not belong to this discipline." });
        return;
      }
    }

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        price: new Prisma.Decimal(parsedPrice),
        stock: parsedStock,
        disciplineId,
        categoryId: categoryId || null,
        featured: featured ?? false,
        status: status ?? "DRAFT",
      },
      include: {
        discipline: true,
        category: true,
        images: true,
      },
    });

    res.status(201).json({ product });
  } catch (error) {
    next(error);
  }
});

// UPDATE PRODUCT
router.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      description,
      price,
      stock,
      disciplineId,
      categoryId,
      featured,
      status,
    } = req.body;

    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      res.status(404).json({ message: "Product not found." });
      return;
    }

    const data: Prisma.ProductUpdateInput = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        res.status(400).json({ message: "Invalid product name." });
        return;
      }
      data.name = name.trim();
    }

    if (slug !== undefined) {
      if (typeof slug !== "string" || !slug.trim()) {
        res.status(400).json({ message: "Invalid product slug." });
        return;
      }
      data.slug = slug.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        res.status(400).json({ message: "Invalid description." });
        return;
      }
      data.description = description.trim();
    }

    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        res.status(400).json({ message: "Invalid price." });
        return;
      }
      data.price = new Prisma.Decimal(parsedPrice);
    }

    if (stock !== undefined) {
      if (!Number.isSafeInteger(stock) || stock < 0) {
        res.status(400).json({ message: "Invalid stock." });
        return;
      }
      data.stock = stock;
    }

    if (featured !== undefined) {
      if (typeof featured !== "boolean") {
        res.status(400).json({ message: "Invalid featured value." });
        return;
      }
      data.featured = featured;
    }

    if (status !== undefined) {
      if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status)) {
        res.status(400).json({ message: "Invalid status." });
        return;
      }
      data.status = status;
    }

    const nextDisciplineId = disciplineId ?? existing.disciplineId;
    const nextCategoryId =
      categoryId === undefined ? existing.categoryId : categoryId;

    if (disciplineId !== undefined && typeof disciplineId !== "string") {
      res.status(400).json({ message: "Invalid discipline." });
      return;
    }

    const discipline = await prisma.discipline.findUnique({
      where: { id: nextDisciplineId },
    });

    if (!discipline) {
      res.status(400).json({ message: "Discipline not found." });
      return;
    }

    if (nextCategoryId !== null) {
      if (typeof nextCategoryId !== "string") {
        res.status(400).json({ message: "Invalid category." });
        return;
      }

      const category = await prisma.category.findFirst({
        where: {
          id: nextCategoryId,
          disciplineId: nextDisciplineId,
        },
      });

      if (!category) {
        res.status(400).json({ message: "Category does not belong to this discipline." });
        return;
      }
    }

    data.discipline = { connect: { id: nextDisciplineId } };
    data.category = nextCategoryId
      ? { connect: { id: nextCategoryId } }
      : { disconnect: true };

    const product = await prisma.product.update({
      where: { id },
      data,
      include: {
        discipline: true,
        category: true,
        images: { orderBy: { position: "asc" } },
      },
    });

    res.json({ product });
  } catch (error) {
    next(error);
  }
});

// DELETE PRODUCT
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
  images: true,
  orderItems: true,
},
    });

    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }

    if (product.orderItems.length > 0) {
      res.status(409).json({
        message: "This product has order history. Archive it instead.",
      });
      return;
    }

    await prisma.product.delete({ where: { id } });

    res.json({ message: "Product deleted successfully." });
  } catch (error) {
    next(error);
  }
});

export default router;
