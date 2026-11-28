import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Support both individual params and legacy DATABASE_URL
function getConnectionUrl(): string {
  const host = process.env.DB_HOST;
  const port = process.env.DB_PORT ?? "5432";
  const name = process.env.DB_NAME ?? "postgres";
  const user = process.env.DB_USER;
  const pass = process.env.DB_PASS;

  if (host && user && pass) {
    // Build a proper URI with the password URL-encoded
    const encodedPass = encodeURIComponent(pass);
    return `postgresql://${user}:${encodedPass}@${host}:${port}/${name}`;
  }

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "Set DB_HOST/DB_USER/DB_PASS/DB_NAME (or DATABASE_URL) in .env"
    );
  }
  return url;
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: getConnectionUrl(),
    ssl: "require",
  },
});
