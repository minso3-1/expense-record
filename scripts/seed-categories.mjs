import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: "file:./prisma/dev.db",
});

const prisma = new PrismaClient({ adapter });

const USER_ID = 2; // если твой id другой — поменяй здесь

const NAMES = ["Продукты", "Транспорт", "Жильё", "Развлечения", "Прочее"];

async function main() {
  const users = await prisma.user.findMany();
  console.log("Пользователи в базе:", users.map((u) => ({ id: u.id, email: u.email })));

  if (!users.some((u) => u.id === USER_ID)) {
    console.log(`Пользователя с id ${USER_ID} нет! Возьми id из списка выше и перезапусти.`);
    return;
  }

  for (const name of NAMES) {
    const exists = await prisma.category.findFirst({
      where: { userId: USER_ID, name },
    });
    if (!exists) {
      await prisma.category.create({ data: { userId: USER_ID, name } });
      console.log("Создана категория:", name);
    } else {
      console.log("Уже есть:", name);
    }
  }

  const all = await prisma.category.findMany({ where: { userId: USER_ID } });
  console.log("Итоговые категории:", all);
}

main()
  .catch((e) => {
    console.error("Ошибка:", e.message ?? e);
  })
  .finally(() => prisma.$disconnect());
