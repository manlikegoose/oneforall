
import "dotenv/config";

import { input, password } from "@inquirer/prompts";
import argon2 from "argon2";
import { prisma } from "../lib/prisma.js";

async function createAdmin() {
  try {
    console.log("\nONEFORALL — Administrator Setup\n");

    const existingAdmin = await prisma.user.findFirst({
      where: { role: "ADMIN" },
      select: { id: true },
    });

    if (existingAdmin) {
      console.log("An administrator account already exists.");
      return;
    }

    const email = (
      await input({
        message: "Administrator email:",
      })
    ).trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.");
    }

    const name = (
      await input({
        message: "Administrator name:",
      })
    ).trim();

    if (name.length < 2 || name.length > 100) {
      throw new Error("Name must be between 2 and 100 characters.");
    }

    const adminPassword = await password({
      message: "Create administrator password:",
      mask: "*",
    });

    if (adminPassword.length < 12 || adminPassword.length > 128) {
      throw new Error("Password must be between 12 and 128 characters.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new Error(
        "An account with this email already exists. Choose another email."
      );
    }

    const passwordHash = await argon2.hash(adminPassword, {
      type: argon2.argon2id,
    });

    const admin = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "ADMIN",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log("\nAdministrator created successfully.");
    console.log(admin);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin().catch((error) => {
  console.error("\nAdministrator setup failed:", error.message);
  process.exitCode = 1;
});
