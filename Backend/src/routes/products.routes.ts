
import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.use(requireAdmin);

// GET all products, including drafts and archived products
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

// CREATE a product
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
      status,
    } = req.body;

    if (
      typeof name !== "string" ||
      typeof slug !== "string" ||
      typeof description !== "string" ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      typeof stock !== "number" ||
      !Number.isInteger(stock) ||
      typeof disciplineId !== "string" ||
      typeof categoryId !== "string"
    ) {
      res.status(400).json({
        message: "Please provide valid product details.",
      });
      return;
    }

    if (
      name.trim().length < 2 ||
      name.trim().length > 150 ||
      slug.trim().length < 2 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim()) ||
      description.trim().length < 1 ||
      price <= 0 ||
      price > 100000000 ||
      stock < 0 ||
      stock > 1000000
    ) {
      res.status(400).json({
        message: "One or more product fields are outside the allowed limits.",
      });
      return;
    }

    const productStatus =
      status === undefined ? "DRAFT" : status;

    if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(productStatus)) {
      res.status(400).json({ message: "Invalid product status." });
      return;
    }

    const [discipline, category] = await Promise.all([
      prisma.discipline.findUnique({ where: { id: disciplineId } }),
      prisma.category.findUnique({ where: { id: categoryId } }),
    ]);

    if (!discipline || !category || category.disciplineId !== disciplineId) {
      res.status(400).json({
        message: "The selected discipline and category are invalid.",
      });
      return;
    }

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        price: new Prisma.Decimal(price),
        stock,
        disciplineId,
        categoryId,
        status: productStatus,
      },
      include: {
        discipline: true,
        category: true,
        images: true,
      },
    });

    res.status(201).json({
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        message: "A product with this slug already exists.",
      });
      return;
    }

    next(error);
  }
});

// UPDATE a product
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
      if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 150) {
        res.status(400).json({ message: "Invalid product name." });
        return;
      }
      data.name = name.trim();
    }

    if (slug !== undefined) {
      if (
        typeof slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())
      ) {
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
      if (typeof price !== "number" || !Number.isFinite(price) || price <= 0 || price > 100000000) {
        res.status(400).json({ message: "Invalid product price." });
        return;
      }
      data.price = new Prisma.Decimal(price);
    }

    if (stock !== undefined) {
      if (!Number.isInteger(stock) || stock < 0 || stock > 1000000) {
        res.status(400).json({ message: "Invalid stock quantity." });
        return;
      }
      data.stock = stock;
    }

    if (status !== undefined) {
      if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status)) {
        res.status(400).json({ message: "Invalid product status." });
        return;
      }
      data.status = status;
    }

    const nextDisciplineId = disciplineId ?? existing.disciplineId;
    const nextCategoryId = categoryId ?? existing.categoryId;

    if (disciplineId !== undefined || categoryId !== undefined) {
      if (
        typeof nextDisciplineId !== "string" ||
        typeof nextCategoryId !== "string"
      ) {
        res.status(400).json({ message: "Invalid discipline or category." });
        return;
      }

      const [discipline, category] = await Promise.all([
        prisma.discipline.findUnique({ where: { id: nextDisciplineId } }),
        prisma.category.findUnique({ where: { id: nextCategoryId } }),
      ]);

      if (!discipline || !category || category.disciplineId !== nextDisciplineId) {
        res.status(400).json({ message: "Invalid discipline and category combination." });
        return;
      }

      data.discipline = { connect: { id: nextDisciplineId } };
      data.category = { connect: { id: nextCategoryId } };
    }

    const product = await prisma.product.update({
      where: { id },
      data,
      include: {
        discipline: true,
        category: true,
        images: true,
      },
    });

    res.json({
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        message: "A product with this slug already exists.",
      });
      return;
    }

    next(error);
  }
});

// DELETE a product
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }

    await prisma.product.delete({ where: { id } });

    res.json({ message: "Product deleted successfully." });
  } catch (error) {
    next(error);
  }
});

export default router;
