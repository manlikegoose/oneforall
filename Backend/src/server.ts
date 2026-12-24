
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { Pool } from "pg";

import productRoutes from "./routes/products.routes.js";
import productImageRoutes from "./routes/product-images.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import accountRoutes from "./routes/account.routes.js";
import adminOrderRoutes from "./routes/admin-orders.routes.js";
import { prisma } from "./lib/prisma.js";
import { processMpesaCallbacks } from "./lib/mpesa-callback.service.js";

import authRoutes from "./routes/auth.routes.js";
import adminBookingRoutes from "./routes/admin-bookings.routes.js";
import adminCustomerRoutes from "./routes/admin-customers.routes.js";
import adminSettingsRoutes from "./routes/admin-settings.routes.js";
import publicProductRoutes from "./routes/public-products.routes.js";
import checkoutRoutes from "./routes/checkout.routes.js";
import mpesaCallbackRoutes from "./routes/mpesa-callback.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import paymentStatusRoutes from "./routes/payment-status.routes.js";
import enquiriesRoutes from "./routes/enquiries.routes.js";
import adminEnquiryRoutes from "./routes/admin-enquiries.routes.js";
import newsletterRoutes from "./routes/newsletter.routes.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is missing from environment variables.");
}

const PgSession = connectPgSimple(session);

const sessionPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));

app.use(
  session({
    name: "oneforall.sid",
    store: new PgSession({
      pool: sessionPool,
      tableName: "user_sessions",
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  }),
);

app.get("/", (_req, res) => {
  res.json({
    name: "ONEFORALL API",
    status: "online",
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "healthy",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/products", productRoutes);
app.use("/api/admin/product-images", productImageRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/bookings", adminBookingRoutes);
app.use("/api/admin/customers", adminCustomerRoutes);
app.use("/api/admin/settings", adminSettingsRoutes);
app.use("/api/products", publicProductRoutes);
app.use("/api/checkout", checkoutRoutes);

// Public Safaricom callback, protected by its own callback token.
app.use("/api/payments", mpesaCallbackRoutes);

// Customer payment endpoints, protected by requireAuth.
app.use("/api/payments", paymentRoutes);
app.use("/api/payment-status", paymentStatusRoutes);
app.use("/api/enquiries", enquiriesRoutes);
app.use("/api/admin/enquiries", adminEnquiryRoutes);
app.use("/api/newsletter", newsletterRoutes);

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error instanceof Error && error.name === "MulterError") {
      res.status(400).json({
        message: "Image upload rejected. Check the file count and size limits.",
      });
      return;
    }

    if (error instanceof Error && error.message.includes("Only JPEG")) {
      res.status(400).json({
        message: error.message,
      });
      return;
    }

    console.error("API error:", error);

    res.status(500).json({
      message: "An unexpected server error occurred.",
    });
  },
);

// Retry callbacks that have not yet been processed.
let callbackWorkerRunning = false;
let shuttingDown = false;

async function retryPendingMpesaCallbacks(): Promise<void> {
  if (callbackWorkerRunning || shuttingDown) {
    return;
  }

  callbackWorkerRunning = true;

  try {
    const pendingCallbacks = await prisma.mpesaCallback.findMany({
      where: {
        processedAt: null,
      },
      select: {
        checkoutRequestId: true,
      },
      distinct: ["checkoutRequestId"],
      orderBy: {
        createdAt: "asc",
      },
      take: 100,
    });

    for (const callback of pendingCallbacks) {
      if (shuttingDown) {
        break;
      }

      try {
        await processMpesaCallbacks(callback.checkoutRequestId);
      } catch (error) {
        console.error(
          `M-Pesa callback retry failed for ${callback.checkoutRequestId}:`,
          error,
        );
      }
    }
  } catch (error) {
    console.error("M-Pesa callback worker error:", error);
  } finally {
    callbackWorkerRunning = false;
  }
}

const server = app.listen(PORT, () => {
  console.log(`ONEFORALL API running on port ${PORT}`);

  // Run once at startup, then every 30 seconds.
  void retryPendingMpesaCallbacks();
});

const callbackWorkerTimer = setInterval(() => {
  void retryPendingMpesaCallbacks();
}, 30_000);

async function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log("Shutting down ONEFORALL API...");

  clearInterval(callbackWorkerTimer);

  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });

  // Wait for any active callback worker run to finish.
  while (callbackWorkerRunning) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  await prisma.$disconnect();
  await sessionPool.end();

  process.exit(0);
}

process.on("SIGINT", () => {
  void shutdown();
});

process.on("SIGTERM", () => {
  void shutdown();
});
