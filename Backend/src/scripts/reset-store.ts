
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting ONEFORALL store reset...");

  await prisma.$transaction(async (tx) => {
    // Remove payment and order records.
    await tx.payment.deleteMany();
    await tx.orderItem.deleteMany();
    await tx.order.deleteMany();

    // Remove bookings and enquiries.
    await tx.booking.deleteMany();
    await tx.enquiry.deleteMany();

    // Remove account-related records.
    await tx.passwordResetToken.deleteMany();

    // Clear existing login sessions.
await tx.$executeRaw`DELETE FROM "user_sessions"`;

    // Remove newsletter subscriptions.
    await tx.newsletterSubscriber.deleteMany();

    // Remove the complete product catalogue.
    // Product image database records cascade automatically.
    await tx.product.deleteMany();

    // Remove categories before disciplines.
    await tx.category.deleteMany();
    await tx.discipline.deleteMany();

    // Remove customer and admin accounts.
    await tx.user.deleteMany();
  });

  console.log("Store reset completed.");
  console.log("Services and service images were preserved.");
}

main()
  .catch((error) => {
    console.error("Store reset failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
