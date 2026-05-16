import { count, db, sql } from "@clinic/db";
import { appointment, doctor, notification as notifications, patient } from "@clinic/db/schema";
import { UserSchema } from "@clinic/db/validators";
import { z } from "zod";

import { adminProcedure, publicProcedure } from "../index";

// Schema for admin dashboard stats response
const AdminDashboardStatsSchema = z.object({
	availableDoctors: z.array(
		z.object({
			id: z.string(),
			name: z.string(),
			specialty: z.string().nullable(),
			available: z.boolean(),
			nextAvailableTime: z.string().nullable()
		})
	),
	last5Records: z.array(
		z.object({
			id: z.string(),
			patientName: z.string(),
			doctorName: z.string(),
			appointmentDate: z.date(),
			status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "PENDING", "NO_SHOW"]),
			type: z.string().nullable()
		})
	),
	appointmentCounts: z.object({
		SCHEDULED: z.number(),
		COMPLETED: z.number(),
		CANCELLED: z.number(),
		PENDING: z.number(),
		NO_SHOW: z.number()
	}),
	monthlyData: z.array(
		z.object({
			month: z.string(),
			appointments: z.number()
		})
	),
	totalDoctors: z.number(),
	totalPatient: z.number(),
	totalAppointments: z.number()
});

// 1. Schema Definitions
export const UserAuthSchema = UserSchema.extend({
	role: z.enum(["admin", "doctor", "patient", "staff"]),
	password: z.string().min(6)
});

export const getAdmiDashboardStats = adminProcedure
	.route({
		method: "GET",
		path: "/admin/stats",
		summary: "Get admin dashboard statistics",
		tags: ["Admin"]
	})
	.output(AdminDashboardStatsSchema)
	.handler(async ({ context }) => {
		// Check admin authorization
		if (context.user?.role !== "admin") {
			throw new Error("Unauthorized: Admin access required");
		}
		const [
			availableDoctors,
			last5Records,
			appointmentCounts,
			monthlyData,
			totalDoctors,
			totalPatient,
			totalAppointments
		] = await Promise.all([
			// Get available doctors
			db.query.doctor.findMany({
				where: { isActive: true },
				limit: 10
			}),

			// Get last 5 appointment records
			db.query.appointment.findMany({
				with: {
					patient: true,
					doctor: true
				},
				orderBy: { createdAt: "desc" },
				limit: 5
			}),

			// Get appointment counts by status
			db
				.select({
					status: appointment.status,
					count: sql<number>`count(*)`
				})
				.from(appointment)
				.groupBy(appointment.status),

			// Get monthly appointment data for the chart
			db
				.select({
					month: sql<string>`to_char(${appointment.appointmentDate}, 'Mon')`,
					appointments: sql<number>`count(*)`
				})
				.from(appointment)
				.where(sql`${appointment.appointmentDate} >= date_trunc('year', CURRENT_DATE)`)
				.groupBy(
					sql`date_trunc('month', ${appointment.appointmentDate}), to_char(${appointment.appointmentDate}, 'Mon')`
				)
				.orderBy(sql`date_trunc('month', ${appointment.appointmentDate})`),

			// Get total doctors count
			db.select({ count: count() }).from(doctor),

			// Get total patients count
			db.select({ count: count() }).from(patient),

			// Get total appointments count
			db.select({ count: count() }).from(appointment)
		]);

		// Transform appointment counts into object
		const countsMap = {
			SCHEDULED: 0,
			COMPLETED: 0,
			CANCELLED: 0,
			PENDING: 0,
			NO_SHOW: 0
		};

		for (const item of appointmentCounts) {
			countsMap[item.status as keyof typeof countsMap] = Number(item.count);
		}

		// Transform availableDoctors to match schema
		const formattedAvailableDoctors = availableDoctors.map(d => ({
			id: d.id,
			name: d.name,
			specialty: d.specialty,
			available: d.isActive ?? false,
			nextAvailableTime: null
		}));

		// Transform last5Records to include patient/doctor names
		const formattedLast5Records = last5Records.map(record => ({
			id: record.id,
			patientName: `${record.patient?.firstName} ${record.patient?.lastName}`,
			doctorName: record.doctor?.name ?? "Unknown",
			appointmentDate: record.appointmentDate,
			status: (record.status ?? "PENDING") as "SCHEDULED" | "COMPLETED" | "CANCELLED" | "PENDING" | "NO_SHOW",
			type: record.type
		}));

		return {
			availableDoctors: formattedAvailableDoctors,
			last5Records: formattedLast5Records,
			appointmentCounts: countsMap,
			monthlyData,
			totalDoctors: totalDoctors[0]?.count ?? 0,
			totalPatient: totalPatient[0]?.count ?? 0,
			totalAppointments: totalAppointments[0]?.count ?? 0
		};
	});

// 2. Procedures Object
export const userAuthProcedures = {
	listUsers: adminProcedure.handler(async ({ context }) => {
		// Passing headers is required for the Admin plugin to authorize the requester
		const result = await context.auth.api.listUsers();
		return result.users;
	}),

	updateUserRole: adminProcedure
		.input(
			z.object({
				userId: z.string(),
				role: z.enum(["admin", "doctor", "patient", "staff"])
			})
		)
		.handler(async ({ input, context }) => {
			const user = await context.auth.api.setRole({
				body: {
					userId: input.userId,
					role: input.role
				},
				headers: context.headers
			});

			return user;
		}),

	createUser: publicProcedure
		.route({
			method: "POST",
			path: "/auth/signup",
			summary: "User signup",
			tags: ["Auth"]
		})
		.input(UserAuthSchema)
		.handler(async ({ input, context }) => {
			const res = await context.db.transaction(async tx => {
				const createRes = await context.auth.api.createUser({
					body: {
						email: input.email,
						password: input.password,
						name: input.name,
						role: input.role,
						data: {
							roleType: input.role
						}
					},
					headers: context.headers
				});

				await tx.insert(notifications).values({
					userId: createRes.user.id,
					clinicId: input.clinicId ?? "",
					title: "Welcome",
					body: "Welcome to our clinic management system!",
					status: "unread",
					priority: "medium",
					type: "system",
					metadata: {}
				});

				return createRes;
			});

			return res;
		}),
	getCurrentUser: adminProcedure.handler(async ({ context }) => {
		const user = await context.auth.api.getUser();
		return user;
	}),

	updateUser: adminProcedure
		.input(
			z.object({
				userId: z.string(),
				email: z.email().optional(),
				name: z.string().optional(),
				phone: z.string().optional(),
				clinicId: z.string().optional(),
				address: z.string().optional(),
				role: z.string().optional(),
				password: z.string().min(6).optional()
			})
		)
		.handler(async ({ input, context }) => {
			// Fields must be wrapped in a `data` object
			const updatedUser = await context.auth.api.adminUpdateUser({
				body: {
					userId: input.userId,
					data: {
						email: input.email,
						name: input.name,
						role: input.role,
						password: input.password,
						phone: input.phone,
						clinicId: input.clinicId,
						address: input.address
					}
				},
				headers: context.headers
			});

			if (!updatedUser) {
				throw new Error("User update failed: No user returned from auth provider");
			}

			return {
				id: updatedUser.id,
				email: updatedUser.email,
				name: updatedUser.name,
				role: updatedUser.role
			};
		}),
	banUser: adminProcedure.input(z.object({ userId: z.string() })).handler(async ({ input, context }) => {
		await context.auth.api.banUser({
			body: { userId: input.userId },
			headers: context.headers
		});
		return { success: true };
	}),

	unbanUser: adminProcedure.input(z.object({ userId: z.string() })).handler(async ({ input, context }) => {
		await context.auth.api.unbanUser({
			body: { userId: input.userId },
			headers: context.headers
		});
		return { success: true };
	}),

	removeUser: adminProcedure.input(z.object({ userId: z.string() })).handler(async ({ input, context }) => {
		await context.auth.api.removeUser({
			body: { userId: input.userId },
			headers: context.headers
		});
		return { success: true };
	}),

	revokeAllUserSessions: adminProcedure
		.input(z.object({ userId: z.string() }))
		.handler(async ({ input, context }) => {
			await context.auth.api.revokeUserSessions({
				body: { userId: input.userId },
				headers: context.headers
			});
			return { success: true };
		}),
	getUserRole: adminProcedure.input(z.object({ userId: z.string() })).handler(async ({ input, context }) => {
		const result = await context.db.query.user.findFirst({
			where: { id: input.userId }
		});
		return result?.role;
	})
};
