import { db } from "@clinic/db";
import { appointment, appointmentStatusEnum, type DbAppointment } from "@clinic/db/schema";
import { AppointmentSchema, AppointmentUpdateSchema } from "@clinic/db/validators";
import { and, count, eq, gte, type InferInsertModel, ilike, lte, or, sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";

export type CreateAppointmentInput = InferInsertModel<typeof appointment>;
// Create appointment
export const createAppointment = protectedProcedure
	.input(AppointmentSchema)
	.output(AppointmentUpdateSchema)
	.handler(async ({ input, context }) => {
		// Check for conflicts - FIXED: Use callback syntax for Date comparison in v2
		const existing = await db.query.appointment.findFirst({
			where: {
				doctorId: input.doctorId,
				appointmentDate: {
					eq: input.appointmentDate
				},
				status: "PENDING",
				clinicId: context.clinicId,
				isDeleted: false
			}
		});

		if (existing) {
			throw new Error("Doctor is already booked at this time");
		}
		if (!context.clinicId) {
			throw new Error("Missing clinicId in context");
		}

		const { clinicId, ...appointmentInput } = input;
		const [newAppointment] = await db
			.insert(appointment)
			.values({
				...appointmentInput,
				clinicId: context.clinicId,
				id: crypto.randomUUID()
			})
			.returning();
		if (!newAppointment) {
			throw new Error("Failed to create appointment");
		}
		return newAppointment;
	});

export const getAppointmentsInRange = protectedProcedure
	.input(
		z.object({
			startDate: z.date(),
			endDate: z.date(),
			doctorId: z.string().optional()
		})
	)
	.output(z.array(z.any()))
	.handler(async ({ input, context }) => {
		const { startDate, endDate, doctorId } = input;
		const clinicId = context.clinicId ?? "";

		const appointments = await db.query.appointment.findMany({
			where: {
				clinicId,
				isDeleted: false,
				appointmentDate: { gte: startDate, lte: endDate },
				...(doctorId && { doctorId })
			},
			with: { patient: true, doctor: true },
			orderBy: { appointmentDate: "asc" }
		});

		return appointments;
	});

export const getAppointments = protectedProcedure
	.input(
		z.object({
			page: z.number().default(1),
			limit: z.number().default(10),
			status: z.enum(appointmentStatusEnum.enumValues).optional(),
			doctorId: z.string().optional(),
			patientId: z.string().optional()
		})
	)
	.handler(async ({ input, context }) => {
		const { page, limit, status, doctorId, patientId } = input;
		const offset = (page - 1) * limit;

		// v2: Build the 'where' object directly
		const whereClause: Record<string, unknown> = {
			clinicId: context.clinicId,
			isDeleted: false,
			...(status && { status }),
			...(doctorId && { doctorId }),
			...(patientId && { patientId })
		};

		const appointments = await db.query.appointment.findMany({
			where: whereClause, // v2 supports object syntax
			limit,
			offset,
			orderBy: { appointmentDate: "desc" }, // v2 supports object syntax
			with: { patient: true, doctor: true }
		});

		// v2 count optimization (if supported by your specific DB driver)
		// or standard select count:
		const [result] = await db
			.select({ value: count() })
			.from(appointment)
			.where(
				and(
					eq(appointment.clinicId, context.clinicId ?? ""),
					eq(appointment.isDeleted, false),
					status ? eq(appointment.status, status) : sql`1=1`,
					doctorId ? eq(appointment.doctorId, doctorId) : sql`1=1`,
					patientId ? eq(appointment.patientId, patientId) : sql`1=1`
				)
			);

		return { appointments, total: result?.value ?? 0 };
	});

export const updateAppointmentStatus = protectedProcedure
	.input(
		z.object({
			id: z.string(),
			status: z.enum(appointmentStatusEnum.enumValues)
		})
	)
	.output(AppointmentUpdateSchema)
	.handler(async ({ input, context }) => {
		// FIXED: Use object syntax for where
		const [updated] = await db
			.update(appointment)
			.set({ status: input.status })
			.where(and(eq(appointment.id, input.id), eq(appointment.clinicId, context.clinicId ?? "")))
			.returning();

		if (!updated) {
			throw new Error("Appointment not found");
		}

		return updated;
	});

export const listAppointments = protectedProcedure
	.input(
		z.object({
			page: z.number().default(1),
			limit: z.number().default(10),
			search: z.string().optional(),
			status: z.enum(appointmentStatusEnum.enumValues).optional(),
			fromDate: z.date().optional(),
			toDate: z.date().optional(),
			patientId: z.string().optional(),
			doctorId: z.string().optional(),
			doctorSpecialty: z.string().optional(),
			type: z.string().optional()
		})
	)
	.output(
		z.object({
			appointments: z.array(z.any()),
			total: z.number(),
			page: z.number(),
			limit: z.number(),
			totalPages: z.number()
		})
	)
	.handler(async ({ input, context }) => {
		const clinicId = context.clinicId ?? "";
		if (!clinicId) {
			throw new Error("Missing clinicId");
		}

		const { page, limit, search, status, fromDate, toDate, patientId, doctorId, doctorSpecialty, type } = input;
		const offset = (page - 1) * limit;

		// 1. Define RQB v2 Filter Object
		const rqbWhere = {
			clinicId,
			isDeleted: false,
			...(status && { status }),
			...(type && { type }),
			...(doctorSpecialty && { doctorSpecialty }),
			...(patientId && { patientId }),
			...(doctorId && { doctorId }),
			...(fromDate && { appointmentDate: { gte: fromDate } }),
			...(toDate && { appointmentDate: { lte: toDate } }),
			...(search && {
				OR: [{ reason: { ilike: `%${search}%` } }, { type: { ilike: `%${search}%` } }]
			})
		};

		// 2. Fetch Data using RQB v2
		const appointmentsList = await db.query.appointment.findMany({
			where: rqbWhere,
			limit,
			offset,
			orderBy: { appointmentDate: "desc" },
			with: { patient: true, doctor: true }
		});

		// 3. Count using Core Builder
		const [totalResult] = await db
			.select({ count: sql<number>`cast(count(*) as integer)` })
			.from(appointment)
			.where(
				and(
					eq(appointment.clinicId, clinicId),
					eq(appointment.isDeleted, false),
					status ? eq(appointment.status, status) : undefined,
					search
						? or(ilike(appointment.reason, `%${search}%`), ilike(appointment.type, `%${search}%`))
						: undefined,
					fromDate ? gte(appointment.appointmentDate, fromDate) : undefined,
					toDate ? lte(appointment.appointmentDate, toDate) : undefined
				)
			);

		const total = totalResult?.count ?? 0;

		return {
			appointments: appointmentsList,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit)
		};
	});
// Get appointment by ID
export const getAppointmentById = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.any())
	.handler(async ({ input, context }) => {
		// FIXED: Use object syntax
		const result = await db.query.appointment.findFirst({
			where: {
				id: input.id,
				clinicId: context.clinicId,
				isDeleted: false
			},
			with: { patient: true, doctor: true }
		});

		if (!result) {
			throw new Error("Appointment not found");
		}

		return result;
	});

// Cancel appointment
export const cancelAppointment = protectedProcedure
	.input(
		z.object({
			id: z.string(),
			reason: z.string().optional()
		})
	)
	.output(AppointmentUpdateSchema)
	.handler(async ({ input, context }) => {
		// FIXED: Use object syntax or callback for update where
		const updateData: Partial<DbAppointment> = {
			status: "CANCELLED"
		};

		if (input.reason) {
			updateData.reason = `Cancelled: ${input.reason}`;
		}

		const [updated] = await db
			.update(appointment)
			.set(updateData)
			.where(and(eq(appointment.id, input.id), eq(appointment.clinicId, context.clinicId ?? "")))
			.returning();

		if (!updated) {
			throw new Error("Appointment not found");
		}

		return updated;
	});
