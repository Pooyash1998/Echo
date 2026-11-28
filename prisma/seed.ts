import { PrismaClient } from "@prisma/client";
import { resetDatabase } from "@/lib/seed-db";

const db = new PrismaClient();

resetDatabase(db)
  .then((r) => console.log(`seeded ${r.children} children; all key routes match expectedRoute`))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
