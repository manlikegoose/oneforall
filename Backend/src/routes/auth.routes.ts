import { Router } from "express";
import argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const RESET_TOKEN_LIFETIME_MS = 30 * 60 * 1000;

function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Register customer
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      name.trim().length < 2 ||
      password.length < 8
    ) {
      return res.status(400).json({
        message:
          "Enter a valid name, email and password of at least 8 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await argon2.hash(password);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: "CUSTOMER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    req.session.userId = user.id;

    req.session.save((error) => {
      if (error) {
        console.error("Registration session save error:", error);

        return res.status(500).json({
          message:
            "Account created, but unable to start your session. Please sign in.",
        });
      }

      return res.status(201).json({ user });
    });
  } catch (error) {
    next(error);
  }
});

// Login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const validPassword = await argon2.verify(user.passwordHash, password);

    if (!validPassword) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({
          message: "Unable to start your session.",
        });
      }
      req.session.userId = user.id;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Login session save error:", saveError);

          return res.status(500).json({
            message: "Unable to save your login session. Please try again.",
          });
        }

        return res.json({
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        });
      });
    });
  } catch (error) {
    next(error);
  }
});

// Request password reset
router.post("/forgot-password", async (req, res, next) => {
  try {
    // Email delivery must be configured before production use.
    if (process.env.NODE_ENV === "production") {
      return res.status(503).json({
        message:
          "Password recovery is not configured yet. Please contact support.",
      });
    }

    const { email } = req.body;

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "Enter a valid email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    // Keep the response generic so account existence isn't disclosed.
    const responseMessage =
      "If an account exists for that email, password recovery can be continued.";

    if (!user) {
      return res.json({ message: responseMessage });
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_LIFETIME_MS);

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const developmentMode =
      process.env.NODE_ENV !== "production" &&
      process.env.ENABLE_DEV_PASSWORD_RESET === "true";

    if (developmentMode) {
      const frontendUrl =
        process.env.FRONTEND_URL ||
        process.env.CLIENT_URL ||
        "http://localhost:5173";

      const developmentResetUrl = `${frontendUrl.replace(/\/$/, "")}/reset-password?token=${rawToken}`;

      return res.json({
        message: responseMessage,
        developmentResetUrl,
      });
    }

    return res.json({ message: responseMessage });
  } catch (error) {
    next(error);
  }
});

// Complete password reset
router.post("/reset-password", async (req, res, next) => {
  try {
    const { token, password } = req.body;

    if (
      typeof token !== "string" ||
      token.length !== 64 ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message:
          "Provide a valid reset link and a password of at least 8 characters.",
      });
    }

    const tokenHash = hashResetToken(token);
    const now = new Date();

    const resetRecord = await prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!resetRecord) {
      return res.status(400).json({
        message:
          "This reset link is invalid or has expired. Request a new one.",
      });
    }

    const passwordHash = await argon2.hash(password);

    await prisma.$transaction(async (transaction) => {
      // Claim the token once, even if two requests arrive together.
      const claimed = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetRecord.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) {
        throw new Error("RESET_TOKEN_ALREADY_USED");
      }

      await transaction.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      });

      await transaction.passwordResetToken.deleteMany({
        where: { userId: resetRecord.userId },
      });

      // Invalidate sessions belonging to this account.
      await transaction.$executeRaw`
        DELETE FROM "user_sessions"
        WHERE "sess" ->> 'userId' = ${resetRecord.userId}
      `;
    });

    return res.json({
      message: "Your password has been changed. Please sign in again.",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "RESET_TOKEN_ALREADY_USED"
    ) {
      return res.status(400).json({
        message: "This reset link has already been used. Request a new one.",
      });
    }

    next(error);
  }
});

// Current user
router.get("/me", requireAuth, (_req, res) => {
  res.json({ user: res.locals.user });
});

// Logout
router.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Unable to sign out.",
      });
    }

    res.clearCookie("oneforall.sid");
    return res.json({ message: "Signed out successfully." });
  });
});

export default router;
