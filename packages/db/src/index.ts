import { join } from "node:path";

import { env } from "@clinic/env/server";
import { getLogger, LOGGER_CATEGORIES_SERVER } from "@clinic/logger/server";
import "@tanstack/react-start/server-only";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const logger = getLogger(LOGGER_CATEGORIES_SERVER.SERVER_DB);

import * as schemas from "#@/schema/index";
import { relations } from "#@/schema/relations";

export * from "drizzle-orm/sql";

const client = postgres(env.DATABASE_URL);

export const db = drizzle({
	client,
	schema: schemas,
	// IMPORTANT: authRelations must come first, since it's using defineRelations as the main relation
	// https://orm.drizzle.team/docs/relations-v2#relations-parts
	relations: { ...relations },
	casing: "camelCase"
});

export async function checkIsDbReady(): Promise<boolean> {
	try {
		await db.execute(sql`SELECT 1`);
		return true;
	} catch {
		return false;
	}
}

let migrationFnCalled = false;

/**
 * Runs pending database migrations on startup.
 * Safe to call every time the server starts since Drizzle tracks applied migrations
 * in the __drizzle_migrations table and skips anything already applied.
 */
export async function migrateDatabase(): Promise<void> {
	const childLogger = logger.with({ fn: "migrateDatabase" });

	if (migrationFnCalled) {
		childLogger.debug("[{fn}] Skipping database migration (already called)");
		return;
	}

	migrationFnCalled = true;

	if (process.env.IS_BUILD) {
		childLogger.info("[{fn}] Skipping database migration during build process: ({env})", {
			env: env.NODE_ENV
		});
		return;
	}

	if (env.NODE_ENV !== "production") {
		childLogger.info("[{fn}] Skipping database migration in non-production environment: ({env})", {
			env: env.NODE_ENV
		});
		return;
	}

	childLogger.info("⏳ Migrating database...");
	try {
		await migrate(db, {
			migrationsFolder: join(import.meta.dirname, "migrations")
		});
		childLogger.info("[{fn}] ✅ Database migration completed");
	} catch (error) {
		childLogger.error("[{fn}] ❌ Database migration failed {error}", { error });
	}
}

export type Database = typeof db;
