
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.session.userId;

    if (!userId) {
      res.status(401).json({ message: "Authentication required." });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      req.session.destroy(() => {});
      res.status(401).json({ message: "Session is no longer valid." });
      return;
    }

    res.locals.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  requireAuth(req, res, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }

    if (res.locals.user?.role !== "ADMIN") {
      res.status(403).json({ message: "Administrator access required." });
      return;
    }

    next();
  });
}
