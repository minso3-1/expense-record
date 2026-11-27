// prisma/seed.ts
// Наполнение базы демо-данными: тестовый пользователь, категории и расходы.
// Запуск: npx prisma db seed

import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  }),
});

const CATEGORIES = ["Продукты", "Транспорт", "Кафе", "Развлечения", "Здоровье"];

const EXPENSES: Array<{
  category: string;
  amount: number;
  description?: string;
  daysAgo: number;
}> = [
  { category: "Продукты", amount: 1240.5, description: "Пятёрочка", daysAgo: 1 },
  { category: "Транспорт", amount: 62, description: "Метро", daysAgo: 1 },
  { category: "Кафе", amount: 890, description: "Кофе с коллегой", daysAgo: 2 },
  { category: "Продукты", amount: 2340.9, description: "Магнит, недельная закупка", daysAgo: 3 },
  { category: "Развлечения", amount: 600, description: "Кино", daysAgo: 3 },
  { category: "Здоровье", amount: 1150, description: "Аптека", daysAgo: 4 },
  { category: "Транспорт", amount: 150, description: "Такси в дождь", daysAgo: 5 },
  { category: "Кафе", amount: 1650, description: "Обед с другом", daysAgo: 6 },
  { category: "Продукты", amount: 480.3, description: "Хлеб и молоко", daysAgo: 7 },
  { category: "Развлечения", amount: 2000, description: "Подписка на стриминг", daysAgo: 9 },
  { category: "Здоровье", amount: 3500, description: "Стоматолог", daysAgo: 11 },
  { category: "Транспорт", amount: 990, description: "Аэроэкспресс", daysAgo: 12 },
];

async function main() {
  const email = "demo@example.com";

  // 1. Демо-пользователь с настоящим bcrypt-хешем пароля demo1234
  const hashedPassword = await bcrypt.hash("demo1234", 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {}, // существующего не перезаписываем — его траты сохранятся
    create: {
      email,
      password: hashedPassword,
    },
  });

  // 2. Категории: создаём только если ещё нет (без @@unique — ищем вручную)
  for (const name of CATEGORIES) {
    const category = await prisma.category.findFirst({
      where: { userId: user.id, name },
    });
    if (!category) {
      await prisma.category.create({
        data: { userId: user.id, name },
      });
    }
  }

  // 3. Демо-расходы: чистим старые демо-данные и создаём заново
  const categories = await prisma.category.findMany({ where: { userId: user.id } });
  const byName = new Map(categories.map((c) => [c.name, c.id]));

  await prisma.expense.deleteMany({ where: { userId: user.id } });

  await prisma.expense.createMany({
    data: EXPENSES.map((e) => ({
      amount: e.amount,
      description: e.description ?? null,
      date: new Date(Date.now() - e.daysAgo * 24 * 60 * 60 * 1000),
      userId: user.id,
      categoryId: byName.get(e.category)!,
    })),
  });

  console.log(
    `Готово: пользователь ${email}, ${CATEGORIES.length} категорий, ${EXPENSES.length} расходов.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
