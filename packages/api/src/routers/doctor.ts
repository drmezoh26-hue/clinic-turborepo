// orpc/router/doctor.ts

import { doctor, workingDay } from "@clinic/db/schema";
import { DoctorCreateSchema, DoctorSchema, DoctorUpdateSchema } from "@clinic/db/validators";
import { and, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";

const WorkingDaySchema = z.object({
	id: z.string(),
	doctorId: z.string(),
	day: z.string(),
	startTime: z.string(),
	endTime: z.string(),
	createdAt: z.date(),
	updatedAt: z.date()
});

const DoctorWithScheduleSchema = DoctorSchema.extend({
	workingDay: z.array(WorkingDaySchema),
	user: z
		.object({
			id: z.string(),
			name: z.string(),
			email: z.string(),
			image: z.string().nullable()
		})
		.nullable(),
	clinic: z
		.object({
			id: z.string(),
			name: z.string()
		})
		.nullable()
});

// Procedures

// Create doctor
export const createDoctor = protectedProcedure
	.input(DoctorCreateSchema)
	.output(DoctorSchema)
	.handler(async ({ input, context }) => {
		const userId = context.user?.id;
		if (!userId) {
			throw new Error("Unauthorized");
		}

		const userRecord = await context.db.query.user.findFirst({
			where: { id: userId }
		});

		if (
			!userRecord ||
			(userRecord.role !== "admin" && userRecord.role !== "superadmin" && userRecord.role !== "staff")
		) {
			throw new Error("Forbidden: Only admin/staff can create doctors");
		}

		let clinicId = input.clinicId;
		if (!clinicId && userRecord.clinicId) {
			clinicId = userRecord.clinicId;
		}

		const [newDoctor] = await context.db
			.insert(doctor)
			.values({
				...input,
				clinicId: clinicId ?? null,
				id: crypto.randomUUID(),
				createdAt: new Date(),
				updatedAt: new Date()
			})
			.returning();

		if (!newDoctor) {
			throw new Error("Failed to create doctor");
		}
		return newDoctor;
	});

// Get doctor by ID
export const getDoctor = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.any())
	.handler(async ({ input, context }) => {
		const doctorData = await context.db.query.doctor.findFirst({
			where: { id: input.id, isDeleted: false },
			with: {
				workingDays: true,
				user: {
					columns: {
						id: true,
						name: true,
						email: true,
						image: true
					}
				},
				clinic: {
					columns: {
						id: true,
						name: true
					}
				}
			}
		});

		return doctorData ?? null;
	});

// Update doctor
export const updateDoctor = protectedProcedure
	.input(
		z.object({
			id: z.string(),
			data: DoctorUpdateSchema
		})
	)
	.output(DoctorSchema)
	.handler(async ({ context, input }) => {
		const [updatedDoctor] = await context.db
			.update(doctor)
			.set({
				...input.data,
				updatedAt: new Date()
			})
			.where(and(eq(doctor.id, input.id), eq(doctor.isDeleted, false)))
			.returning();

		if (!updatedDoctor) {
			throw new Error("Doctor not found");
		}

		return updatedDoctor;
	});

// Delete doctor (soft delete)
export const deleteDoctor = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.object({ success: z.boolean(), id: z.string() }))
	.handler(async ({ context, input }) => {
		const [deletedDoctor] = await context.db
			.update(doctor)
			.set({
				isDeleted: true,
				deletedAt: new Date(),
				updatedAt: new Date()
			})
			.where(eq(doctor.id, input.id))
			.returning({ id: doctor.id });

		if (!deletedDoctor) {
			throw new Error("Doctor not found");
		}

		return { success: true, id: deletedDoctor.id };
	});

// Permanent delete doctor
export const permanentlyDeleteDoctor = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.object({ success: z.boolean() }))
	.handler(async ({ context, input }) => {
		// Delete working days first
		await context.db.delete(workingDay).where(eq(workingDay.doctorId, input.id));

		// Delete doctor
		await context.db.delete(doctor).where(eq(doctor.id, input.id));

		return { success: true };
	});

// Get available doctors for a specific date
export const getAvailableDoctors = protectedProcedure
	.input(
		z.object({
			date: z.date(),
			specialty: z.string().optional(),
			clinicId: z.string().optional()
		})
	)
	.output(z.array(DoctorWithScheduleSchema))
	.handler(async ({ context, input }) => {
		const dayOfWeek = input.date.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase() as
			| "MONDAY"
			| "TUESDAY"
			| "WEDNESDAY"
			| "THURSDAY"
			| "FRIDAY"
			| "SATURDAY"
			| "SUNDAY";

		const rqbWhere = {
			isActive: true,
			isDeleted: false,
			status: "ACTIVE" as const,
			...(input.clinicId && { clinicId: input.clinicId }),
			...(input.specialty && { specialty: input.specialty })
		};

		const doctorsList = await context.db.query.doctor.findMany({
			where: rqbWhere,
			with: {
				workingDays: {
					where: { day: dayOfWeek }
				},
				user: {
					columns: {
						id: true,
						name: true,
						email: true,
						image: true
					}
				},
				clinic: {
					columns: {
						id: true,
						name: true
					}
				}
			}
		});
		return doctorsList
			.filter(d => (d.workingDays?.length ?? 0) > 0)
			.map(d => ({ ...d, workingDay: d.workingDays ?? [] }));
	});

// Get doctor schedule (working days)
export const getDoctorSchedule = protectedProcedure
	.input(z.object({ doctorId: z.string(), date: z.date().optional() }))
	.output(z.array(WorkingDaySchema))
	.handler(async ({ context, input }) => {
		const schedule = await context.db.query.workingDay.findMany({
			where: { doctorId: input.doctorId },
			orderBy: { day: "asc" }
		});

		return schedule;
	});

// Add working day to doctor schedule
export const addWorkingDay = protectedProcedure
	.input(
		z.object({
			doctorId: z.string(),
			day: z.enum(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]),
			startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
			endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
		})
	)
	.output(WorkingDaySchema)
	.handler(async ({ context, input }) => {
		// Check if working day already exists for this doctor and day
		const existing = await context.db.query.workingDay.findFirst({
			where: {
				doctorId: input.doctorId,
				day: input.day
			}
		});

		if (existing) {
			// Update existing
			const [updated] = await context.db
				.update(workingDay)
				.set({
					startTime: input.startTime,
					endTime: input.endTime,
					updatedAt: new Date()
				})
				.where(eq(workingDay.id, existing.id))
				.returning();
			if (!updated) {
				throw new Error("Failed to update working day");
			}
			return updated;
		}

		// Create new
		const [newWorkingDay] = await context.db
			.insert(workingDay)
			.values({
				id: crypto.randomUUID(),
				doctorId: input.doctorId,
				day: input.day,
				startTime: input.startTime,
				endTime: input.endTime,
				createdAt: new Date(),
				updatedAt: new Date()
			})
			.returning();
		if (!newWorkingDay) {
			throw new Error("Failed to create working day");
		}

		return newWorkingDay;
	});

// Remove working day
export const removeWorkingDay = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.object({ success: z.boolean() }))
	.handler(async ({ context, input }) => {
		await context.db.delete(workingDay).where(eq(workingDay.id, input.id));
		return { success: true };
	});

// List doctors with pagination and filters
export const listDoctors = protectedProcedure
	.input(
		z.object({
			page: z.number().min(1).default(1),
			limit: z.number().min(1).max(100).default(10),
			offset: z.number().optional(),

			search: z.string().optional(),
			status: z
				.enum(["ACTIVE", "INACTIVE", "PENDING", "SUSPENDED", "COMPLETED", "CANCELLED", "EXPIRED", "ON_HOLD"])
				.optional(),
			isActive: z.boolean().optional(),
			specialty: z.string().optional(),
			clinicId: z.string().optional(),
			sortBy: z.enum(["name", "createdAt", "rating", "specialty"]).default("createdAt"),
			sortOrder: z.enum(["asc", "desc"]).default("desc")
		})
	)
	.output(
		z.object({
			doctors: z.array(DoctorSchema),
			total: z.number(),
			page: z.number(),
			limit: z.number(),
			totalPages: z.number()
		})
	)
	.handler(async ({ input, context }) => {
		const {
			page,
			limit,
			offset: manualOffset,
			search,
			status,
			isActive,
			specialty,
			clinicId: inputClinicId,
			sortBy,
			sortOrder
		} = input;
		const offset = manualOffset ?? (page - 1) * limit;
		const clinicId = inputClinicId ?? context.clinicId ?? "";

		// 1. Define RQB v2 Filter Object
		const rqbWhere = {
			clinicId,
			isDeleted: false,
			...(status && { status }),
			...(isActive !== undefined && { isActive }),
			...(specialty && { specialty }),
			...(search && {
				OR: [
					{ name: { ilike: `%${search}%` } },
					{ specialty: { ilike: `%${search}%` } },
					{ phone: { ilike: `%${search}%` } },
					{ email: { ilike: `%${search}%` } },
					{ department: { ilike: `%${search}%` } }
				]
			})
		};

		// 2. Fetch Data using RQB v2
		const doctorsList = await context.db.query.doctor.findMany({
			where: rqbWhere,
			limit,
			offset,
			orderBy: { [sortBy]: sortOrder },
			with: {
				workingDays: true,
				user: {
					columns: {
						id: true,
						name: true,
						email: true,
						image: true
					}
				},
				clinic: {
					columns: {
						id: true,
						name: true
					}
				}
			}
		});

		// 3. Count using Core Builder
		const [totalResult] = await context.db
			.select({ count: sql<number>`cast(count(*) as integer)` })
			.from(doctor)
			.where(
				and(
					eq(doctor.clinicId, clinicId),
					eq(doctor.isDeleted, false),
					status ? eq(doctor.status, status) : undefined,
					isActive === undefined ? undefined : eq(doctor.isActive, isActive),
					specialty ? eq(doctor.specialty, specialty) : undefined,
					search
						? or(
								ilike(doctor.name, `%${search}%`),
								ilike(doctor.specialty, `%${search}%`),
								ilike(doctor.phone, `%${search}%`),
								ilike(doctor.email, `%${search}%`)
							)
						: undefined
				)
			);

		const total = totalResult?.count ?? 0;

		return {
			doctors: doctorsList,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit)
		};
	});

// Get doctors by specialty
export const getDoctorsBySpecialty = protectedProcedure
	.input(
		z.object({
			specialty: z.string(),
			clinicId: z.string().optional()
		})
	)
	.output(z.array(DoctorSchema))
	.handler(async ({ context, input }) => {
		const rqbWhere = {
			specialty: input.specialty,
			isActive: true,
			isDeleted: false,
			...(input.clinicId && { clinicId: input.clinicId })
		};

		const doctorsList = await context.db.query.doctor.findMany({
			where: rqbWhere,
			orderBy: { name: "asc" }
		});

		return doctorsList;
	});

// Get doctor statistics
// Get doctor statistics
export const getDoctorStatistics = protectedProcedure
	.input(
		z.object({
			doctorId: z.string(),
			startDate: z.date().optional(),
			endDate: z.date().optional()
		})
	)
	.output(
		z.object({
			totalAppointments: z.number(),
			completedAppointments: z.number(),
			cancelledAppointments: z.number(),
			averageRating: z.number().nullable(),
			totalPatients: z.number(),
			totalRevenue: z.number(),
			upcomingAppointments: z.number()
		})
	)
	.handler(async ({ context, input }) => {
		const { doctorId, startDate, endDate } = input;

		const appointments = await context.db.query.appointment.findMany({
			where: {
				doctorId,
				isDeleted: false,
				...(startDate || endDate
					? {
							appointmentDate: {
								...(startDate && { gte: startDate }),
								...(endDate && { lte: endDate })
							}
						}
					: {})
			}
		});

		// Rest of your logic remains the same...
		const totalAppointments = appointments.length;
		const completedAppointments = appointments.filter(a => a.status === "COMPLETED").length;
		const cancelledAppointments = appointments.filter(a => a.status === "CANCELLED").length;

		const upcomingAppointments = appointments.filter(a => {
			const appointmentDate = new Date(a.appointmentDate);
			return appointmentDate > new Date() && (a.status === "CONFIRMED" || a.status === "PENDING");
		}).length;

		const uniquePatients = new Set(appointments.map(a => a.patientId)).size;

		const totalRevenue = appointments
			.filter(a => a.status === "COMPLETED" && a.appointmentPrice)
			.reduce((sum, a) => sum + (a.appointmentPrice ?? 0), 0);

		const doctorRating = await context.db.query.doctor.findFirst({
			where: { id: doctorId },
			columns: { rating: true }
		});

		return {
			totalAppointments,
			completedAppointments,
			cancelledAppointments,
			averageRating: doctorRating?.rating ?? null,
			totalPatients: uniquePatients,
			totalRevenue,
			upcomingAppointments
		};
	});

// Bulk update doctor status
export const bulkUpdateDoctorStatus = protectedProcedure
	.input(
		z.object({
			doctorIds: z.array(z.string()),
			isActive: z.boolean(),
			status: z
				.enum(["ACTIVE", "INACTIVE", "PENDING", "SUSPENDED", "COMPLETED", "CANCELLED", "EXPIRED", "ON_HOLD"])
				.optional()
		})
	)
	.output(z.object({ updatedCount: z.number() }))
	.handler(async ({ context, input }) => {
		const updateData: Partial<typeof doctor.$inferInsert> = {
			isActive: input.isActive,
			updatedAt: new Date()
		};

		if (input.status) {
			updateData.status = input.status;
		}

		const result = await context.db
			.update(doctor)
			.set(updateData)
			.where(inArray(doctor.id, input.doctorIds))
			.returning({ id: doctor.id });

		return { updatedCount: result.length };
	});

// Get unique specialties
export const getSpecialties = protectedProcedure
	.input(
		z.object({
			clinicId: z.string().optional()
		})
	)
	.output(z.array(z.string()))
	.handler(async ({ context, input }) => {
		let whereClause = and(eq(doctor.isDeleted, false));

		if (input.clinicId) {
			whereClause = and(whereClause, eq(doctor.clinicId, input.clinicId));
		}

		const result = await context.db
			.selectDistinct({ specialty: doctor.specialty })
			.from(doctor)
			.where(whereClause)
			.orderBy(doctor.specialty);

		return result.map(r => r.specialty);
	});
