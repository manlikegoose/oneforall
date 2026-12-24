
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const disciplines = [
  {
    name: "Architecture",
    slug: "architecture",
    description:
      "Architecture, interiors, artwork, furniture, lighting, objects, home décor and services.",
  },
  {
    name: "Food",
    slug: "food",
    description: "Organic fresh produce and organic packaged food.",
  },
  {
    name: "Clothing",
    slug: "clothing",
    description:
      "Clothing and fashion, including future ONEFORALL collections.",
  },
];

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
  await prisma.$transaction(
    async (tx) => {
      const disciplineIds: Record<string, string> = {};

      // Create missing disciplines without overwriting existing records.
      for (const discipline of disciplines) {
        let existing = await tx.discipline.findFirst({
          where: {
            OR: [
              { slug: discipline.slug },
              { name: discipline.name },
            ],
          },
        });

        if (!existing) {
          existing = await tx.discipline.create({
            data: discipline,
          });

          console.log(`Created discipline: ${discipline.name}`);
        } else {
          console.log(`Discipline already exists: ${discipline.name}`);
        }

        disciplineIds[discipline.slug] = existing.id;
      }

      const architectureId = disciplineIds["architecture"];

      // Create missing Architecture categories.
      for (const categoryName of architectureCategories) {
        const categorySlug = `architecture-${categoryName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")}`;

        const existing = await tx.category.findFirst({
          where: {
            OR: [
              { slug: categorySlug },
              {
                name: categoryName,
                disciplineId: architectureId,
              },
            ],
          },
        });

        if (!existing) {
          await tx.category.create({
            data: {
              name: categoryName,
              slug: categorySlug,
              disciplineId: architectureId,
            },
          });

          console.log(`Created category: ${categoryName}`);
        } else {
          console.log(`Category already exists: ${categoryName}`);
        }
      }
    },
    {
      maxWait: 10000,
      timeout: 60000,
    }
  );

  console.log("ONEFORALL catalogue seeded successfully.");
}

main()
  .catch((error) => {
    console.error("Catalogue seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
