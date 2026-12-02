import { execSync } from "node:child_process";
import { config } from "dotenv";

export default function () {
  const testEnv = config({ path: ".env.test" }).parsed ?? {};
  const url = testEnv.DATABASE_URL ?? "";

  if (!url.includes("test")) {
    throw new Error(
      `DATABASE_URL w .env.test nie wygląda na bazę testową: ${url}`,
    );
  }

  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, ...testEnv },
  });
}