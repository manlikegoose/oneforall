import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(requireAdmin);

// List all customer service enquiries
router.get("/", async (_req, res, next) => {
  try {
    const enquiries = await prisma.enquiry.findMany({
      orderBy: { createdAt: "desc" },
    });

    res.json({ enquiries });
  } catch (error) {
    next(error);
  }
});

// Update an enquiry's status
router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "NEW",
      "REVIEWING",
      "RESPONDED",
      "CLOSED",
    ];

    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ message: "Invalid enquiry status." });
      return;
    }

    const existing = await prisma.enquiry.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      res.status(404).json({ message: "Enquiry not found." });
      return;
    }

    const enquiry = await prisma.enquiry.update({
      where: { id: req.params.id },
      data: { status },
    });

    res.json({
      message: "Enquiry status updated.",
      enquiry,
    });
  } catch (error) {
    next(error);
  }
});

export default router;