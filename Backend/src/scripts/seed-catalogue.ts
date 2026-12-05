import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const catalogue = [
  {
    name: "Art",
    slug: "art",
    description: "Curated artworks and collectible pieces.",
    categories: ["Original Art", "Prints", "Sculpture", "Photography"],
  },
  {
    name: "Interiors",
    slug: "interiors",
    description: "Objects and pieces for considered interiors.",
    categories: ["Furniture", "Lighting", "Decorative Objects", "Textiles"],
  },
  {
    name: "Architecture",
    slug: "architecture",
    description: "Architectural objects and design-led pieces.",
    categories: ["Architectural Objects", "Books", "Design Objects"],
  },
];

async function main() {
  for (const item of catalogue) {
    const discipline = await prisma.discipline.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
      },
      create: {
        name: item.name,
        slug: item.slug,
        description: item.description,
      },
    });

    for (const categoryName of item.categories) {
      const slug = `${item.slug}-${categoryName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}`;

      await prisma.category.upsert({
        where: { slug },
        update: {
          name: categoryName,
          disciplineId: discipline.id,
        },
        create: {
          name: categoryName,
          slug,
          disciplineId: discipline.id,
        },
      });
    }
  }

  console.log("ONEFORALL catalogue seeded successfully.");
}

main()
  .catch((error) => {
    console.error("Catalogue seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });