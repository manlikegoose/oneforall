
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.use(requireAdmin);

const defaultSettings: Record<string, string> = {
  studioName: "ONEFORALL",
  studioEmail: "studio@oneforall.design",
  studioPhone: "+254 700 000 000",
  studioLocation: "Nairobi, Kenya",
  currency: "KES",
  architecturePrice: "585000",
  interiorPrice: "415000",
  materialsPrice: "235000",
  consultationPrice: "23500",
  consultationDuration: "90",
};

router.get("/", async (_req, res, next) => {
  try {
    const saved = await prisma.studioSetting.findMany();

    const settings = { ...defaultSettings };

    for (const item of saved) {
      settings[item.key] = item.value;
    }

    res.json({ settings });
  } catch (error) {
    next(error);
  }
});

router.put("/", async (req, res, next) => {
  try {
    const allowedKeys = Object.keys(defaultSettings);
    const updates = req.body.settings;

    if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
      res.status(400).json({ message: "Invalid settings data." });
      return;
    }

    const entries = Object.entries(updates);

    if (
      entries.length === 0 ||
      entries.some(
        ([key, value]) =>
          !allowedKeys.includes(key) ||
          typeof value !== "string" ||
          value.length > 300
      )
    ) {
      res.status(400).json({ message: "Invalid settings values." });
      return;
    }

    const priceKeys = [
      "architecturePrice",
      "interiorPrice",
      "materialsPrice",
      "consultationPrice",
      "consultationDuration",
    ];

    for (const key of priceKeys) {
      if (key in updates) {
        const value = Number(updates[key]);

        if (!Number.isSafeInteger(value) || value <= 0) {
          res.status(400).json({
            message: `Invalid value for ${key}.`,
          });
          return;
        }
      }
    }

    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.studioSetting.upsert({
          where: { key },
          update: { value: value as string },
          create: { key, value: value as string },
        })
      )
    );

    const saved = await prisma.studioSetting.findMany();
    const settings = { ...defaultSettings };

    for (const item of saved) {
      settings[item.key] = item.value;
    }

    res.json({
      message: "Studio settings saved successfully.",
      settings,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
