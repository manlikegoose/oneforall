
import { Router } from "express";
import argon2 from "argon2";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
} as const;

// CUSTOMER REGISTRATION
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      res.status(400).json({ message: "Please provide valid registration details." });
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      res.status(400).json({ message: "Name must be between 2 and 100 characters." });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ message: "Please provide a valid email address." });
      return;
    }

    if (password.length < 12 || password.length > 128) {
      res.status(400).json({
        message: "Password must be between 12 and 128 characters.",
      });
      return;
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        passwordHash,
        role: "CUSTOMER",
      },
      select: publicUserSelect,
    });

    req.session.regenerate((error) => {
      if (error) {
        next(error);
        return;
      }

      req.session.userId = user.id;

      req.session.save((saveError) => {
        if (saveError) {
          next(saveError);
          return;
        }

        res.status(201).json({
          message: "Account created successfully.",
          user,
        });
      });
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }

    next(error);
  }
});

// CUSTOMER OR ADMIN SIGN-IN
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ message: "Email and password are required." });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      password
    );

    if (!passwordMatches) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    req.session.regenerate((error) => {
      if (error) {
        next(error);
        return;
      }

      req.session.userId = user.id;

      req.session.save((saveError) => {
        if (saveError) {
          next(saveError);
          return;
        }

        const { passwordHash: _passwordHash, ...safeUser } = user;

        res.json({
          message: "Signed in successfully.",
          user: {
            id: safeUser.id,
            name: safeUser.name,
            email: safeUser.email,
            role: safeUser.role,
          },
        });
      });
    });
  } catch (error) {
    next(error);
  }
});

// CURRENT ACCOUNT
router.get("/me", requireAuth, (_req, res) => {
  res.json({ user: res.locals.user });
});

// SIGN-OUT
router.post("/logout", (req, res, next) => {
  req.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }

    res.clearCookie("oneforall.sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.json({ message: "Signed out successfully." });
  });
});

export default router;
