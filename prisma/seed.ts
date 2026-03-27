import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaClient, UserRole, AuthType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { createHash } from "crypto";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

async function main() {
  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: "admin@roastertan.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@roastertan.com",
      passwordHash: hashPassword("admin123"),
      authType: AuthType.EMAIL,
      emailVerified: true,
      role: UserRole.ADMIN,
    },
  });

  // Create sample dishes
  const dishes = await Promise.all([
    prisma.dish.create({
      data: {
        name: "Chicken Adobo Bowl",
        description: "Classic Filipino chicken adobo braised in soy sauce and vinegar, served over garlic rice with a soft-boiled egg.",
        imageUrl: "/placeholder-dish.jpg",
        price: 85,
        costPrice: 35,
        ingredients: "Chicken, soy sauce, vinegar, garlic, bay leaves, rice, egg",
        tags: ["contains-dairy"],
        available: true,
      },
    }),
    prisma.dish.create({
      data: {
        name: "Sinigang na Baboy Bowl",
        description: "Sour pork soup with tamarind broth, kangkong, radish, and string beans. Served with steamed rice and soft-boiled egg.",
        imageUrl: "/placeholder-dish.jpg",
        price: 95,
        costPrice: 42,
        ingredients: "Pork, tamarind, kangkong, radish, string beans, rice, egg",
        tags: ["spicy"],
        available: true,
      },
    }),
    prisma.dish.create({
      data: {
        name: "Kare-Kare Bowl",
        description: "Rich peanut-based oxtail stew with eggplant, string beans, and banana blossom. Served with bagoong, rice, and soft-boiled egg.",
        imageUrl: "/placeholder-dish.jpg",
        price: 110,
        costPrice: 55,
        ingredients: "Oxtail, peanut sauce, eggplant, string beans, banana blossom, bagoong, rice, egg",
        tags: ["contains-nuts"],
        available: true,
        orderLimit: 20,
      },
    }),
  ]);

  // Create today's menu schedule
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const dish of dishes) {
    await prisma.menuSchedule.upsert({
      where: { dishId_date: { dishId: dish.id, date: today } },
      update: {},
      create: {
        dishId: dish.id,
        date: today,
        published: true,
        orderLimit: dish.orderLimit,
      },
    });
  }

  // Create business config
  await prisma.businessConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      businessName: "Roaster Tan",
      openDays: ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
      openTime: "08:00",
      closeTime: "18:00",
      maintenanceMode: false,
      announcementActive: false,
    },
  });

  console.log("Seed complete:", { admin: admin.email, dishes: dishes.length });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
