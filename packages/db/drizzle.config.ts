import { env } from "@clinic/env/server";
import dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";

dotenv.config({
	path: "../env/.env"
});

export default defineConfig({
	breakpoints: true,
	casing: "camelCase",

	strict: true,
	verbose: true,
	schema: "./src/schema/index.ts",
	out: "./src/migrations",
	dialect: "postgresql",
	dbCredentials: {
		url: env.DATABASE_URL
	}
});
