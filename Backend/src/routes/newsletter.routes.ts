
import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

const router = Router();

// Public newsletter subscription
router.post("/subscribe", async (req, res, next) => {
  try {
    const { email, consent } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      res.status(400).json({
        message: "Please enter your email address.",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      res.status(400).json({
        message: "Please enter a valid email address.",
      });
      return;
    }

    if (consent !== true) {
      res.status(400).json({
        message: "Please agree to receive newsletter updates.",
      });
      return;
    }

    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing && !existing.unsubscribedAt) {
      res.json({
        message: "This email is already subscribed.",
      });
      return;
    }

    if (existing) {
      await prisma.newsletterSubscriber.update({
        where: { email: normalizedEmail },
        data: {
          unsubscribedAt: null,
          consentedAt: new Date(),
        },
      });
    } else {
      await prisma.newsletterSubscriber.create({
        data: {
          email: normalizedEmail,
        },
      });
    }

    res.status(201).json({
      message: "Thank you for subscribing to ONEFORALL!",
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.json({
        message: "This email is already subscribed.",
      });
      return;
    }

    next(error);
  }
});

export default router;
