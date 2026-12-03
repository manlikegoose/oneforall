
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

// Protected administrator access test
router.get("/status", requireAdmin, (_req, res) => {
  res.json({
    message: "Administrator access granted.",
    area: "ONEFORALL Admin",
  });
});

export default router;
