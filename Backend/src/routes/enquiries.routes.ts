import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(requireAuth);

// Submit a service enquiry for the signed-in customer
router.post("/", async (req, res, next) => {
  try {
    const user = res.locals.user as {
      id: string;
      name: string;
      email: string;
    };

    const { projectType, location, message, phone } = req.body;

    const allowedServices = [
      "Architecture",
      "Interior Architecture",
      "Materials & Specification",
    ];

    if (!allowedServices.includes(projectType)) {
      res.status(400).json({ message: "Please select a valid service." });
      return;
    }

    if (
      typeof message !== "string" ||
      message.trim().length < 10 ||
      message.trim().length > 10000
    ) {
      res.status(400).json({
        message: "Please provide project details between 10 and 10,000 characters.",
      });
      return;
    }

    if (
      phone !== undefined &&
      (typeof phone !== "string" || phone.trim().length > 40)
    ) {
      res.status(400).json({ message: "Please provide a valid phone number." });
      return;
    }

    if (
      location !== undefined &&
      (typeof location !== "string" || location.trim().length > 200)
    ) {
      res.status(400).json({ message: "Project location is too long." });
      return;
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        name: user.name,
        email: user.email,
        phone: typeof phone === "string" ? phone.trim() || null : null,
        projectType,
        location:
          typeof location === "string" ? location.trim() || null : null,
        message: message.trim(),
      },
    });

    res.status(201).json({
      message: "Your enquiry has been received. The studio will be in touch.",
      enquiry: {
        id: enquiry.id,
        status: enquiry.status,
        createdAt: enquiry.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;