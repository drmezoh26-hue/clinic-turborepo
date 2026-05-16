// routes/demo/patient-router.ts

import * as schema from "@clinic/db/schema";
import { appointment, immunization, patient, payment, prescription } from "@clinic/db/schema";
import { and, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";

// ================ SCHEMAS ================

export const PatientSchema = z.object({
	id: z.string(),
	clinicId: z.string(),
	userId: z.string(),
	email: z.string().nullable(),
	phone: z.string().nullable(),
	emergencyContactNumber: z.string().nullable(),
	firstName: z.string(),
	lastName: z.string(),
	dateOfBirth: z.date(),
	gender: z.enum(schema.genderEnum.enumValues).nullable(),
	maritalStatus: z.enum(schema.maritalStatusEnum.enumValues).nullable(),
	nutritionalStatus: z.enum(schema.nutritionalStatusEnum.enumValues).nullable(),
	address: z.string().nullable(),
	emergencyContactName: z.string().nullable(),
	relation: z.string().nullable(),
	allergies: z.string().nullable(),
	medicalConditions: z.string().nullable(),
	medicalHistory: z.string().nullable(),
	image: z.string().nullable(),
	colorCode: z.string().nullable(),
	role: z.enum(schema.roleEnum.enumValues).nullable(),
	status: z.enum(schema.statusEnum.enumValues).nullable(),
	isActive: z.boolean().nullable(),
	deletedAt: z.date().nullable(),
	isDeleted: z.boolean().nullable(),
	createdById: z.string().nullable(),
	updatedById: z.string().nullable(),
	bloodGroup: z.enum(schema.bloodGroupEnum.enumValues).nullable(),
	createdAt: z.date(),
	updatedAt: z.date()
});

export const PatientCreateSchema = PatientSchema.omit({
	id: true,
	clinicId: true,
	createdAt: true,
	updatedAt: true,
	deletedAt: true,
	isDeleted: true,
	createdById: true,
	updatedById: true
});

export const PatientUpdateSchema = PatientCreateSchema.partial();

export const PatientWithRelationsSchema = PatientSchema.extend({
	appointments: z.array(z.any()).optional(),
	medicalRecords: z.array(z.any()).optional(),
	encounters: z.array(z.any()).optional(),
	immunizations: z.array(z.any()).optional(),
	vitalSigns: z.array(z.any()).optional(),
	prescriptions: z.array(z.any()).optional(),
	growthRecords: z.array(z.any()).optional(),
	payments: z.array(z.any()).optional(),
	guardians: z.array(z.any()).optional()
});

// ================ PATIENT PROCEDURES ================

// Create patient
export const createPatient = protectedProcedure
	.input(PatientCreateSchema)
	.output(PatientSchema)
	.handler(async ({ input, context }) => {
		const [newPatient] = await context.db
			.insert(patient)
			.values({
				...input,
				clinicId: context.clinicId ?? "default-clinic-id",
				createdById: context.user?.id ?? "",
				id: crypto.randomUUID(),
				createdAt: new Date(),
				updatedAt: new Date()
			})
			.returning();

		if (!newPatient) {
			throw new Error("Failed to create patient");
		}
		return newPatient;
	});
// Get patient by ID
export const getPatient = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(PatientSchema.nullable())
	.handler(async ({ input, context }) => {
		// ✅ Use v2 object syntax
		const result = await context.db.query.patient.findFirst({
			where: {
				id: input.id,
				clinicId: context.clinicId ?? "",
				isDeleted: false
			}
		});
		return result ?? null;
	});
// Get patient with full details (appointments, medical records, etc.)
// Get patient with full details (appointments, medical records, etc.)
export const getPatientWithDetails = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(PatientWithRelationsSchema.nullable())
	.handler(async ({ input, context }) => {
		// ✅ Use v2 object syntax for where
		const result = await context.db.query.patient.findFirst({
			where: {
				id: input.id,
				clinicId: context.clinicId ?? "",
				isDeleted: false
			},
			with: {
				appointments: {
					with: {
						doctor: true,
						service: true
					},
					orderBy: { appointmentDate: "desc" } // ✅ v2 object syntax
				},
				medicalRecords: {
					with: {
						doctor: true,
						encounters: true
					},
					orderBy: { createdAt: "desc" } // ✅ v2 object syntax
				},
				encounters: {
					with: {
						doctor: true
					},
					orderBy: { date: "desc" } // ✅ v2 object syntax
				},
				immunizations: {
					orderBy: { date: "desc" } // ✅ v2 object syntax
				},
				vitalSigns: {
					orderBy: { recordedAt: "desc" } // ✅ v2 object syntax
				},
				prescriptions: {
					with: {
						doctor: true,
						prescribedItems: true
					},
					orderBy: { issuedDate: "desc" } // ✅ v2 object syntax
				},
				growthRecords: {
					orderBy: { recordedAt: "desc" } // ✅ v2 object syntax
				},
				payments: {
					orderBy: { paymentDate: "desc" } // ✅ v2 object syntax
				},
				guardians: {
					with: {
						user: true
					}
				}
			}
		});
		return result ?? null;
	});
// List patients with pagination and filters
// List patients with pagination and filters
export const listPatients = protectedProcedure
	.input(
		z.object({
			page: z.number().default(1),
			limit: z.number().default(10),
			offset: z.number().optional(),
			search: z.string().optional(),
			status: z.enum(schema.statusEnum.enumValues).optional(),
			isActive: z.boolean().optional(),
			gender: z.enum(schema.genderEnum.enumValues).optional(),
			bloodGroup: z.enum(schema.bloodGroupEnum.enumValues).optional()
		})
	)
	.output(
		z.object({
			patients: z.array(PatientSchema),
			total: z.number(),
			page: z.number(),
			limit: z.number(),
			totalPages: z.number()
		})
	)
	.handler(async ({ input, context }) => {
		const { page, limit, offset: manualOffset, search, status, isActive, gender, bloodGroup } = input;
		const offset = manualOffset ?? (page - 1) * limit;
		const clinicId = context.clinicId ?? "";

		// 1. Define RQB v2 Filter Object
		const rqbWhere = {
			clinicId,
			isDeleted: false,
			...(status && { status }),
			...(isActive !== undefined && { isActive }),
			...(gender && { gender }),
			...(bloodGroup && { bloodGroup }),
			...(search && {
				OR: [
					{ firstName: { ilike: `%${search}%` } },
					{ lastName: { ilike: `%${search}%` } },
					{ email: { ilike: `%${search}%` } },
					{ phone: { ilike: `%${search}%` } }
				]
			})
		};

		// 2. Fetch Data using RQB v2
		const patientsList = await context.db.query.patient.findMany({
			where: rqbWhere,
			limit,
			offset,
			orderBy: { createdAt: "desc" }
		});

		// 3. Count using Core Builder (Requires converting RQB logic to SQL expressions)
		const [totalResult] = await context.db
			.select({ count: sql<number>`cast(count(*) as integer)` })
			.from(schema.patient) // Ensure this matches your table export
			.where(
				and(
					eq(schema.patient.clinicId, clinicId),
					eq(schema.patient.isDeleted, false),
					status ? eq(schema.patient.status, status) : undefined,
					isActive === undefined ? undefined : eq(schema.patient.isActive, isActive),
					search
						? or(
								ilike(schema.patient.firstName, `%${search}%`),
								ilike(schema.patient.lastName, `%${search}%`),
								ilike(schema.patient.phone, `%${search}%`)
							)
						: undefined
				)
			);

		const total = totalResult?.count ?? 0;

		return {
			patients: patientsList,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit)
		};
	});

// Update patient
export const updatePatient = protectedProcedure
	.input(
		z.object({
			id: z.string(),
			data: PatientUpdateSchema
		})
	)
	.output(PatientSchema)
	.handler(async ({ input, context }) => {
		const [updated] = await context.db
			.update(patient)
			.set({
				...input.data,
				updatedById: context.user?.id,
				updatedAt: new Date()
			})
			.where(and(eq(patient.id, input.id), eq(patient.clinicId, context.clinicId ?? "")))
			.returning();

		if (!updated) {
			throw new Error("Patient not found");
		}

		return updated;
	});

// Soft delete patient
export const deletePatient = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.boolean())
	.handler(async ({ input, context }) => {
		await context.db
			.update(patient)
			.set({
				isDeleted: true,
				deletedAt: new Date(),
				updatedAt: new Date()
			})
			.where(and(eq(patient.id, input.id), eq(patient.clinicId, context.clinicId ?? "")));
		return true;
	});

// Hard delete patient (permanent)
export const hardDeletePatient = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.boolean())
	.handler(async ({ input, context }) => {
		await context.db
			.delete(patient)
			.where(and(eq(patient.id, input.id), eq(patient.clinicId, context.clinicId ?? "")));
		return true;
	});

// Get patient statistics
export const getPatientStats = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(
		z.object({
			totalAppointments: z.number(),
			completedAppointments: z.number(),
			cancelledAppointments: z.number(),
			totalPayments: z.number(),
			paidAmount: z.number(),
			dueAmount: z.number(),
			totalPrescriptions: z.number(),
			activePrescriptions: z.number(),
			totalImmunizations: z.number(),
			lastVisit: z.date().nullable(),
			nextAppointment: z.date().nullable()
		})
	)
	.handler(async ({ input, context }) => {
		const patientId = input.id;

		// Get appointment stats
		const [appointmentStats] = await context.db
			.select({
				total: sql<number>`count(*)`,
				completed: sql<number>`sum(case when ${appointment.status} = 'COMPLETED' then 1 else 0 end)`,
				cancelled: sql<number>`sum(case when ${appointment.status} = 'CANCELLED' then 1 else 0 end)`,
				lastVisit: sql<Date>`max(case when ${appointment.status} = 'COMPLETED' then ${appointment.appointmentDate} else null end)`,
				nextAppointment: sql<Date>`min(case when ${appointment.appointmentDate} > datetime('now') and ${appointment.status} not in ('CANCELLED', 'COMPLETED') then ${appointment.appointmentDate} else null end)`
			})
			.from(appointment)
			.where(and(eq(appointment.patientId, patientId), eq(appointment.isDeleted, false)));

		// Get payment stats
		const [paymentStats] = await context.db
			.select({
				total: sql<number>`count(*)`,
				paidAmount: sql<number>`coalesce(sum(${payment.amountPaid}), 0)`,
				totalAmount: sql<number>`coalesce(sum(${payment.totalAmount}), 0)`
			})
			.from(payment)
			.where(and(eq(payment.patientId, patientId), eq(payment.isDeleted, false)));

		// Get prescription stats
		const [prescriptionStats] = await context.db
			.select({
				total: sql<number>`count(*)`,
				active: sql<number>`sum(case when ${prescription.status} = 'active' then 1 else 0 end)`
			})
			.from(prescription)
			.where(eq(prescription.patientId, patientId));

		// Get immunization count
		const [immunizationCount] = await context.db
			.select({ count: sql<number>`count(*)` })
			.from(immunization)
			.where(and(eq(immunization.patientId, patientId), eq(immunization.isDeleted, false)));

		return {
			totalAppointments: appointmentStats?.total ?? 0,
			completedAppointments: appointmentStats?.completed ?? 0,
			cancelledAppointments: appointmentStats?.cancelled ?? 0,
			totalPayments: paymentStats?.total ?? 0,
			paidAmount: paymentStats?.paidAmount ?? 0,
			dueAmount: (paymentStats?.totalAmount ?? 0) - (paymentStats?.paidAmount ?? 0),
			totalPrescriptions: prescriptionStats?.total ?? 0,
			activePrescriptions: prescriptionStats?.active ?? 0,
			totalImmunizations: immunizationCount?.count ?? 0,
			lastVisit: appointmentStats?.lastVisit ?? null,
			nextAppointment: appointmentStats?.nextAppointment ?? null
		};
	});
export const searchPatients = protectedProcedure
	.input(
		z.object({
			query: z.string(),
			limit: z.number().default(20),
			includeDeleted: z.boolean().default(false)
		})
	)
	.output(z.array(PatientSchema))
	.handler(async ({ input, context }) => {
		const { query, limit, includeDeleted } = input;

		const results = await context.db.query.patient.findMany({
			where: {
				clinicId: context.clinicId ?? "",
				isDeleted: includeDeleted ? undefined : false,
				OR: [
					{ firstName: { ilike: `%${query}%` } },
					{ lastName: { ilike: `%${query}%` } },
					{ email: { ilike: `%${query}%` } },
					{ phone: { ilike: `%${query}%` } }
				]
			},
			limit,
			orderBy: { firstName: "asc" }
		});

		return results;
	});

// Bulk create patients
export const bulkCreatePatients = protectedProcedure
	.input(z.array(PatientCreateSchema))
	.output(z.array(PatientSchema))
	.handler(async ({ input, context }) => {
		const patientsToInsert = input.map(patientData => ({
			...patientData,
			id: crypto.randomUUID(),
			clinicId: context.clinicId ?? "",
			createdById: context.user?.id ?? "",
			createdAt: new Date(),
			updatedAt: new Date()
		}));

		const results = await context.db.insert(patient).values(patientsToInsert).returning();
		return results;
	});

// Export all procedures
export const patientRouter = {
	createPatient,
	getPatient,
	getPatientWithDetails,
	listPatients,
	updatePatient,
	deletePatient,
	hardDeletePatient,
	getPatientStats,
	searchPatients,
	bulkCreatePatients
};
