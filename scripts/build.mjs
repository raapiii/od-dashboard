import { execSync } from "node:child_process";

const run = (cmd, extraEnv = {}) => {
  execSync(cmd, {
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
};

run("npx prisma generate");

const dbUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL;

if (process.env.VERCEL === "1" && dbUrl) {
  console.log("[vercel-build] Syncing PostgreSQL schema and seeding initial data if empty...");
  run("npx prisma db push --skip-generate", { DATABASE_URL: dbUrl });
  run("npx tsx prisma/seed.ts --if-empty", { DATABASE_URL: dbUrl });
}

run("npx next build");
