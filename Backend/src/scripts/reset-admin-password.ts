
import "dotenv/config";

import { input, password } from "@inquirer/prompts";
import argon2 from "argon2";
import { prisma } from "../lib/prisma.js";

async function resetAdminPassword() {
  try {
    console.log("\nONEFORALL — Admin Password Reset\n");

    const email = (
      await input({
        message: "Administrator email:",
      })
    ).trim().toLowerCase();

    const admin = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!admin || admin.role !== "ADMIN") {
      throw new Error("No administrator account found with that email.");
    }

    console.log(`\nResetting password for: ${admin.email}`);

    const newPassword = await password({
      message: "Enter new password:",
      mask: "*",
    });

    if (newPassword.length < 12 || newPassword.length > 128) {
      throw new Error("Password must be between 12 and 128 characters.");
    }

    const confirmPassword = await password({
      message: "Confirm new password:",
      mask: "*",
    });

    if (newPassword !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    await prisma.user.update({
      where: { id: admin.id },
      data: { passwordHash },
    });

    console.log("\nAdmin password reset successfully.");
  } finally {
    await prisma.$disconnect();
  }
}

resetAdminPassword().catch((error) => {
  console.error("\nPassword reset failed:", error.message);
  process.exitCode = 1;
});
