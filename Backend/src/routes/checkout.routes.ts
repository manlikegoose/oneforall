
import { Router, type Request, type Response } from "express";
import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

type CheckoutItem = {
  productId: string;
  quantity: number;
};

router.post("/", async (req: Request, res: Response) => {
  try {
    const userId = res.locals.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const body = req.body as { items?: CheckoutItem[] };

    if (
      !Array.isArray(body.items) ||
      body.items.length === 0 ||
      body.items.length > 30
    ) {
      return res.status(400).json({
        message: "Provide between 1 and 30 checkout items.",
      });
    }

    const seen = new Set<string>();

    for (const item of body.items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !item.productId.trim() ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100
      ) {
        return res.status(400).json({
          message: "Each item needs a valid product ID and quantity.",
        });
      }

      if (seen.has(item.productId)) {
        return res.status(400).json({
          message: "Duplicate product IDs are not allowed.",
        });
      }

      seen.add(item.productId);
    }

    const result = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: {
          id: { in: body.items!.map((item) => item.productId) },
          status: "PUBLISHED",
        },
        select: {
          id: true,
          name: true,
          price: true,
          stock: true,
        },
      });

      if (products.length !== body.items!.length) {
        throw new Error("PRODUCT_UNAVAILABLE");
      }

      const productMap = new Map(
        products.map((product) => [product.id, product]),
      );

      let subtotal = new Prisma.Decimal(0);

      const orderItems = body.items!.map((item) => {
        const product = productMap.get(item.productId);

        if (!product) {
          throw new Error("PRODUCT_UNAVAILABLE");
        }

        if (product.stock < item.quantity) {
          throw new Error(`INSUFFICIENT_STOCK:${product.name}`);
        }

        const unitPrice = new Prisma.Decimal(product.price.toString());

        subtotal = subtotal.add(
          unitPrice.mul(item.quantity),
        );

        return {
          productId: product.id,
          quantity: item.quantity,
          unitPrice,
        };
      });

      // Reserve stock atomically. If any reservation fails,
      // the entire transaction rolls back.
      for (const item of body.items!) {
        const reservation = await tx.product.updateMany({
          where: {
            id: item.productId,
            status: "PUBLISHED",
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (reservation.count !== 1) {
          throw new Error("STOCK_CHANGED");
        }
      }

      const deliveryFee = new Prisma.Decimal(0);
      const total = subtotal.add(deliveryFee);

      const orderNumber =
        `OFA-${Date.now()}-${randomBytes(3)
          .toString("hex")
          .toUpperCase()}`;

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: "PENDING",
          subtotal,
          deliveryFee,
          total,
          items: {
            create: orderItems,
          },
          payments: {
            create: {
              amount: total,
              provider: "MPESA",
              status: "PENDING",
            },
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          payments: {
            select: {
              id: true,
              amount: true,
              status: true,
              provider: true,
            },
          },
        },
      });

      return order;
    });

    return res.status(201).json({
      message: "Order created successfully. Payment is pending.",
      order: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PRODUCT_UNAVAILABLE") {
        return res.status(400).json({
          message: "One or more products are unavailable.",
        });
      }

      if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
        return res.status(409).json({
          message: `Insufficient stock for ${error.message.split(":")[1]}.`,
        });
      }

      if (error.message === "STOCK_CHANGED") {
        return res.status(409).json({
          message: "Stock changed during checkout. Please try again.",
        });
      }
    }

    console.error("Checkout error:", error);

    return res.status(500).json({
      message: "Unable to create your order.",
    });
  }
});

export default router;
