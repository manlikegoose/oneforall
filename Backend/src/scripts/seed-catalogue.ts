
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const architectureCategories = [
  "Original Art",
  "Prints",
  "Sculpture",
  "Photography",
  "Furniture",
  "Lighting",
  "Decorative Objects",
  "Textiles",
  "Architectural Objects",
  "Books",
  "Design Objects",
];

async function main() {
  await prisma.$transaction(async (tx) => {
    // Protect products that are part of existing order history.
    const productsWithOrders = await tx.product.findMany({
      where: {
        orderItems: {
          some: {},
        },
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (productsWithOrders.length > 0) {
      const productList = productsWithOrders
        .map((product) => `${product.name} (${product.id})`)
        .join(", ");

      throw new Error(
        `Catalogue reset stopped. These products are linked to orders: ${productList}. No catalogue data was deleted.`
      );
    }

    // Remove test products first. ProductImage database records
    // are deleted automatically through the Prisma cascade relation.
    await tx.product.deleteMany();

    // Categories must be removed before their disciplines.
    await tx.category.deleteMany();
    await tx.discipline.deleteMany();

    // Create the three new main departments.
    const architecture = await tx.discipline.create({
      data: {
        name: "Architecture",
        slug: "architecture",
        description:
          "Architecture, interiors, artwork, furniture, lighting, objects, home décor and services.",
      },
    });

    await tx.discipline.create({
      data: {
        name: "Food",
        slug: "food",
        description:
          "Organic fresh produce and organic packaged food.",
      },
    });

    await tx.discipline.create({
      data: {
        name: "Clothing",
        slug: "clothing",
        description:
          "Clothing and fashion, including future ONEFORALL collections.",
      },
    });

    // Architecture has categories. Food and Clothing remain flat.
    for (const categoryName of architectureCategories) {
      const categorySlug = `architecture-${categoryName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}`;

      await tx.category.create({
        data: {
          name: categoryName,
          slug: categorySlug,
          disciplineId: architecture.id,
        },
      });
    }
  });

  console.log("ONEFORALL catalogue reset and seeded successfully.");
}

main()
  .catch((error) => {
    console.error("Catalogue seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
