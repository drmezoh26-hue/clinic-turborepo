import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "@clinic/db";
import type { Role } from "@clinic/db/schema";
import * as schema from "@clinic/db/schema";
import { env } from "@clinic/env/server";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, customSession, openAPI, twoFactor } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { count, eq } from "drizzle-orm";
import { isProduction } from "std-env";

import { ac, admin as adminRole, doctor, patient, staff } from "./permissions";
import { getSettings } from "./settings";

// Helper function to safely execute queries
async function safeDbQuery<T>(queryFn: () => Promise<T>): Promise<T> {
	try {
		return await queryFn();
	} catch (error) {
		console.error("Database query error:", error);
		throw error;
	}
}

export const auth = betterAuth({
	appName: "Clinic", // Required for 2FA/OTP emails
	baseURL: env.BETTER_AUTH_URL,
	// basePath: join(env.BETTER_AUTH_URL, "auth"),
	trustedOrigins: [env.CORS_ORIGIN],
	secret: env.BETTER_AUTH_SECRET,

	databaseHooks: {
		user: {
			create: {
				before: async (user, ctx) => {
					const [settings, result] = await Promise.all([
						getSettings(),
						safeDbQuery(() =>
							db
								.select()
								.from(schema.configStore)
								.where(eq(schema.configStore.key, "admin_onboarded"))
								.then(res => res[0])
						)
					]);

					const isOnboarded = result?.value === "true";

					if (settings.requireInvite) {
						const invite = ctx?.body?.invite as string | undefined;
						if (!invite) {
							throw new APIError("BAD_REQUEST", {
								message: "Invite code is required for registration."
							});
						}

						const inviteRecord = await safeDbQuery(() =>
							db
								.select()
								.from(schema.invite)
								.where(eq(schema.invite.code, invite))
								.then(res => res[0])
						);

						if (
							!inviteRecord ||
							(inviteRecord.expiresAt && inviteRecord.expiresAt < new Date()) ||
							inviteRecord.usedBy !== null
						) {
							throw new APIError("BAD_REQUEST", {
								message: "Invite code is invalid or has expired."
							});
						}
					}

					// Determine role based on onboarding status
					const role = isOnboarded ? "patient" : "admin";

					return {
						data: { ...user, role }
					};
				},

				after: async (user, ctx) => {
					try {
						const userRole = user.role as Role;
						const clinicData = ctx?.body?.clinicData as { name?: string; address?: string } | undefined;
						const inviteCode = ctx?.body?.invite as string | undefined;

						// Find or create clinic
						let clinicId: string;
						if (clinicData?.name) {
							const newClinic = await safeDbQuery(() =>
								db
									.insert(schema.clinic)
									.values({
										id: crypto.randomUUID(),
										name: clinicData.name ?? "",
										address: clinicData.address || "",
										email: user.email,
										createdAt: new Date(),
										updatedAt: new Date()
									})
									.returning({ id: schema.clinic.id })
							);
							clinicId = newClinic[0]?.id ?? "";
						} else {
							const defaultClinic = await safeDbQuery(() =>
								db
									.select()
									.from(schema.clinic)
									.where(eq(schema.clinic.name, "Default Clinic"))
									.limit(1)
									.then(res => res[0])
							);

							if (defaultClinic) {
								clinicId = defaultClinic.id;
							} else {
								const newDefault = await safeDbQuery(() =>
									db
										.insert(schema.clinic)
										.values({
											id: crypto.randomUUID(),
											name: "Default Clinic",
											address: "Default Address",
											createdAt: new Date(),
											updatedAt: new Date()
										})
										.returning({ id: schema.clinic.id })
								);
								clinicId = newDefault[0]?.id ?? "";
							}
						}

						// Connect user to clinic
						await safeDbQuery(() =>
							db.insert(schema.clinicMember).values({
								userId: user.id,
								role: userRole,
								clinicId,
								createdAt: new Date(),
								updatedAt: new Date()
							})
						);

						// Update user with clinic ID
						await safeDbQuery(() =>
							db
								.update(schema.user)
								.set({ clinicId, updatedAt: new Date() })
								.where(eq(schema.user.id, user.id))
						);

						// Create role-specific records
						const roleRecordData = {
							id: crypto.randomUUID(),
							userId: user.id,
							email: user.email,
							clinicId,
							role: userRole,
							createdAt: new Date(),
							updatedAt: new Date()
						};

						if (userRole === "doctor") {
							await safeDbQuery(() =>
								db.insert(schema.doctor).values({
									...roleRecordData,
									name: user.name || "",
									specialty: "General"
								})
							);
						} else if (userRole === "staff") {
							await safeDbQuery(() =>
								db.insert(schema.staff).values({
									...roleRecordData,
									name: user.name || "",
									address: ""
								})
							);
						} else if (userRole === "patient") {
							const [firstName, ...lastParts] = (user.name || "").split(" ");
							await safeDbQuery(() =>
								db.insert(schema.patient).values({
									...roleRecordData,
									firstName: firstName || "",
									lastName: lastParts.join(" ") || "",
									dateOfBirth: new Date(0)
								})
							);
						}

						// Mark invite as used
						if (inviteCode) {
							await safeDbQuery(() =>
								db
									.update(schema.invite)
									.set({ usedBy: user.id, usedAt: new Date() })
									.where(eq(schema.invite.code, inviteCode))
							);
						}

						// Set onboarding flag if first admin
						if (userRole === "admin") {
							const adminCount = await safeDbQuery(() =>
								db
									.select({ count: count() })
									.from(schema.user)
									.where(eq(schema.user.role, "admin"))
									.then(res => res[0]?.count || 0)
							);

							if (adminCount === 1) {
								await safeDbQuery(() =>
									db
										.insert(schema.configStore)
										.values({ key: "admin_onboarded", value: "true" })
										.onConflictDoNothing()
								);
							}
						}

						// Create user quota
						const settings = await getSettings();
						await safeDbQuery(() =>
							db.insert(schema.userQuota).values({
								userId: user.id,
								quota: userRole === "admin" ? -1 : settings.defaultUserQuota,
								fileCountQuota: userRole === "admin" ? -1 : settings.defaultUserFileCountQuota,
								inviteQuota: userRole === "admin" ? -1 : settings.defaultInvitesQuota,
								updatedAt: new Date()
							})
						);
					} catch (error) {
						console.error(`Post-create error for ${user.email}:`, error);
					}
				}
			},

			delete: {
				before: async user => {
					const userFiles = await safeDbQuery(() =>
						db.select({ id: schema.file.id }).from(schema.file).where(eq(schema.file.userId, user.id))
					);

					if (userFiles.length > 0) {
						console.log(`Would delete ${userFiles.length} files for user ${user.id}`);
					}
				}
			}
		}
	},

	database: drizzleAdapter(db, {
		provider: "pg",
		schema
	}),

	session: {
		cookieCache: {
			enabled: true,
			maxAge: 5 * 60
		}
	},

	emailAndPassword: {
		enabled: true
	},

	experimental: {
		joins: false
	},

	user: {
		deleteUser: { enabled: true },
		additionalFields: {
			role: { type: "string", required: false, input: false },
			apiKey: { type: "string", required: false, input: false },
			clinicId: { type: "string", required: false, input: true },
			address: { type: "string", required: false, input: true },
			phone: { type: "string", required: false, input: true }
		}
	},

	hooks: {
		before: createAuthMiddleware(async ctx => {
			if (ctx.path === "/sign-up/email") {
				const settings = await getSettings();
				if (!settings.signUpEnabled) {
					throw new APIError("FORBIDDEN", {
						message: "User sign-up is disabled at the moment."
					});
				}
			}
		})
	},

	plugins: [
		admin({
			ac,
			roles: {
				admin: adminRole,
				doctor,
				staff,
				patient
			}
		}),
		openAPI({
			theme: "deepSpace"
		}),
		twoFactor(),
		customSession(async ({ user, session }) => {
			const [fullUser, userQuota, userClinics] = await Promise.all([
				safeDbQuery(() =>
					db
						.select()
						.from(schema.user)
						.where(eq(schema.user.id, user.id))
						.limit(1)
						.then(res => res[0])
				),
				safeDbQuery(() =>
					db
						.select()
						.from(schema.userQuota)
						.where(eq(schema.userQuota.userId, user.id))
						.limit(1)
						.then(res => res[0])
				),
				safeDbQuery(() =>
					db
						.select({
							id: schema.clinic.id,
							name: schema.clinic.name,
							email: schema.clinic.email,
							role: schema.clinicMember.role,
							createdAt: schema.clinicMember.createdAt
						})
						.from(schema.clinicMember)
						.innerJoin(schema.clinic, eq(schema.clinicMember.clinicId, schema.clinic.id))
						.where(eq(schema.clinicMember.userId, user.id))
				)
			]);

			const primaryClinic = fullUser?.clinicId
				? await safeDbQuery(() =>
						db
							.select()
							.from(schema.clinic)
							.where(eq(schema.clinic.id, fullUser.clinicId as string))
							.limit(1)
							.then(res => res[0])
					)
				: null;

			return {
				user: {
					...user,
					role: fullUser?.role,
					clinicId: fullUser?.clinicId,
					phone: fullUser?.phone,
					address: fullUser?.address,
					quota: userQuota,
					primaryClinic: primaryClinic || undefined,
					clinics:
						userClinics?.map(cm => ({
							id: cm.id,
							name: cm.name,
							email: cm.email,
							memberRole: cm.role,
							joinedAt: cm.createdAt,
							isPrimary: cm.id === fullUser?.clinicId
						})) || []
				},
				session
			};
		}),
		tanstackStartCookies()
	],

	advanced: {
		cookiePrefix: "__bauth",
		ipAddress: {
			ipAddressHeaders: ["x-forwarded-for", "x-real-ip", "cf-connecting-ip", "true-client-ip"]
		},
		defaultCookieAttributes: {
			httpOnly: true,
			sameSite: isProduction ? "strict" : "none",
			secure: true
		},
		telemetry: {
			enabled: false
		}
	}
});

export type AuthSession = typeof auth.$Infer.Session;
export type Session = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;
export type User = Session["user"] & {
	role: string | null;
	clinicId: string | null;
	phone?: string | null;
	address?: string | null;
	quota?: {
		userId: string;
		quota: number;
		usedQuota: number;
		fileCount: number;
		fileCountQuota: number;
		inviteCount: number;
		inviteQuota: number;
		updatedAt: Date;
	};
	primaryClinic?: {
		id: string;
		name: string;
		address: string | null;
		phone: string | null;
		email: string | null;
		timezone: string | null;
		isDeleted: boolean;
		createdAt: Date;
		updatedAt: Date;
	};
	clinics: Array<{
		id: string;
		name: string;
		email: string | null;
		memberRole: string | null;
		joinedAt: Date;
		isPrimary: boolean;
	}>;
};
export type Clinic = NonNullable<User["primaryClinic"]>;
export type UserClinic = User["clinics"][number];
export type UserRole = User["role"];
