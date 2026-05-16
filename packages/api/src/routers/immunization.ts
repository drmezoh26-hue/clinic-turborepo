// src/server/routers/immunization.router.ts

import { db } from "@clinic/db";
import {
	type AdverseEvent,
	adverseEvent,
	type ImmunizationStatus,
	immunization,
	type VaccineInventory,
	vaccineInventory
} from "@clinic/db/schema";
import type { ImmunizationSchema, PatientSchema, VaccineScheduleSchema } from "@clinic/db/validators";
import { between, eq, gte, inArray, lte } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { calculateAgeInDays } from "../utils/growth";

type ImmunizationRecord = z.infer<typeof ImmunizationSchema>;
type VaccineScheduleRecord = z.infer<typeof VaccineScheduleSchema>;
type PatientRecord = z.infer<typeof PatientSchema>;

type ImmunizationWithRelations = ImmunizationRecord & {
	administeredBy?: { id: string; name: string } | null;
	adverseEvents?: AdverseEvent[];
	batch?: VaccineInventory | null;
	patient?: PatientRecord;
};

type CatchUpDose = {
	doseNumber: number;
	recommendedDate: Date;
	vaccineName: string;
};

type CatchUpRecommendation = {
	vaccineName: string;
	missingDoses: number;
	catchUpDoses: CatchUpDose[];
	priority: "high" | "medium" | "normal" | "low";
	notes: string;
};

// Helper function to calculate age in days from timestamp (milliseconds)

// Shared logic function for getting immunization schedule (used by reminders)
async function getPatientImmunizationScheduleLogic(params: {
	patientId: string;
	includePastDue?: boolean;
	db: typeof db;
}) {
	const { patientId, db } = params;

	// Get patient data with demographics
	const patientData = await db.query.patient.findFirst({
		where: { id: patientId },
		with: {
			immunizations: true
		}
	});

	if (!patientData?.immunizations) {
		throw new Error("Patient not found");
	}

	const ageInDays = calculateAgeInDays(patientData.dateOfBirth);
	const ageInMonths = Math.floor(ageInDays / 30.44);
	const ageInYears = Math.floor(ageInMonths / 12);
	console.log(`Patient age: ${ageInYears} years, ${ageInMonths % 12} months, ${ageInDays % 30} days`);
	// Get all vaccine schedules
	const allVaccines = await db.query.vaccineSchedule.findMany({
		where: { isDeleted: false },
		orderBy: { ageInDaysMin: "asc" }
	});

	// Get administered vaccines
	const administered = patientData.immunizations.filter(imm => !imm.isDeleted);

	// Create a map of administered vaccines by name
	const administeredMap = new Map<string, ImmunizationRecord[]>();
	for (const admin of administered) {
		if (!administeredMap.has(admin.vaccine)) {
			administeredMap.set(admin.vaccine, []);
		}
		administeredMap.get(admin.vaccine)?.push(admin);
	}

	// Calculate due and upcoming vaccines
	const dueVaccines: (VaccineScheduleRecord & {
		administeredRecords: ImmunizationRecord[];
		completedDoses: number;
		totalRequiredDoses: number;
		nextDoseNumber: number;
		status: string;
	})[] = [];
	const upcomingVaccines: (VaccineScheduleRecord & {
		eligibleDate: Date;
		daysUntilEligible: number;
	})[] = [];
	const completedVaccines: (VaccineScheduleRecord & {
		administeredRecords: ImmunizationRecord[];
		completedDoses: number;
		totalRequiredDoses: number;
		status: string;
	})[] = [];
	const overdueVaccines: (VaccineScheduleRecord & {
		administeredRecords: ImmunizationRecord[];
		completedDoses: number;
		totalRequiredDoses: number;
		status: string;
		nextDoseNumber?: number;
	})[] = [];

	for (const vaccine of allVaccines) {
		const adminRecords = administeredMap.get(vaccine.vaccineName) ?? [];
		const completedDoses = adminRecords.length;
		const totalRequiredDoses = (vaccine.totalDoses ?? vaccine.dosesRequired) || 1;
		const isComplete = completedDoses >= totalRequiredDoses;

		// Check if vaccine is age-appropriate
		const minAgeDays = vaccine.ageInDaysMin ?? 0;
		const maxAgeDays = vaccine.ageInDaysMax ?? Number.POSITIVE_INFINITY;
		const isAgeAppropriate = ageInDays >= minAgeDays && ageInDays <= maxAgeDays;

		if (isComplete) {
			completedVaccines.push({
				...vaccine,
				administeredRecords: adminRecords,
				completedDoses,
				totalRequiredDoses,
				status: "COMPLETED" as const
			});
		} else if (isAgeAppropriate) {
			const nextDoseNumber = completedDoses + 1;
			const isOverdue = adminRecords.length === 0 && ageInDays > maxAgeDays;

			const vaccineData = {
				...vaccine,
				administeredRecords: adminRecords,
				completedDoses,
				totalRequiredDoses,
				nextDoseNumber,
				status: isOverdue ? ("OVERDUE" as const) : ("PENDING" as const)
			};

			if (isOverdue) {
				overdueVaccines.push(vaccineData);
			} else {
				dueVaccines.push(vaccineData);
			}
		} else if (ageInDays < minAgeDays) {
			upcomingVaccines.push({
				...vaccine,
				eligibleDate: new Date(Date.now() + (minAgeDays - ageInDays) * 24 * 60 * 60 * 1000),
				daysUntilEligible: minAgeDays - ageInDays
			});
		} else if (ageInDays > maxAgeDays && !isComplete) {
			overdueVaccines.push({
				...vaccine,
				administeredRecords: adminRecords,
				completedDoses,
				totalRequiredDoses,
				status: "OVERDUE" as const
			});
		}
	}

	return {
		due: dueVaccines,
		upcoming: upcomingVaccines,
		completed: completedVaccines,
		overdue: overdueVaccines
	};
}

// Record single immunization with inventory management
export const recordImmunization = protectedProcedure
	.input(
		z.object({
			patientId: z.string(),
			vaccineName: z.string(),
			date: z.date(),
			dose: z.string(),
			lotNumber: z.string().optional(),
			administeredByStaffId: z.string().optional(),
			notes: z.string().optional(),
			batchId: z.string().optional()
		})
	)
	.output(z.any())
	.handler(async ({ input, context }) => {
		// Check and decrement inventory if batchId provided
		if (input.batchId) {
			const batch = await db.query.vaccineInventory.findFirst({
				where: { id: input.batchId }
			});

			if (!batch || batch.quantity <= 0) {
				throw new Error("Insufficient vaccine stock");
			}

			await db
				.update(vaccineInventory)
				.set({
					quantity: batch.quantity - 1,
					updatedAt: new Date()
				})
				.where(eq(vaccineInventory.id, input.batchId));
		}

		const [record] = await db
			.insert(immunization)
			.values({
				id: crypto.randomUUID(),
				recordId: crypto.randomUUID(),
				clinicId: context.clinicId ?? "",
				patientId: input.patientId,
				vaccine: input.vaccineName,
				date: input.date,
				dose: input.dose,
				lotNumber: input.lotNumber,
				administeredByStaffId: input.administeredByStaffId,
				notes: input.notes,
				isDeleted: false
			})
			.returning();

		return record;
	});

// Batch immunization recording
export const batchRecordImmunizations = protectedProcedure
	.input(
		z.object({
			immunizations: z.array(
				z.object({
					patientId: z.string(),
					vaccineName: z.string(),
					dose: z.string(),
					lotNumber: z.string().optional(),
					notes: z.string().optional()
				})
			),
			administeredByStaffId: z.string(),
			administrationDate: z.date()
		})
	)
	.output(z.any())
	.handler(async ({ input, context }) => {
		const results: ImmunizationRecord[] = [];
		const errors: {
			patientId: string;
			vaccineName: string;
			error: string;
		}[] = [];

		for (const imm of input.immunizations) {
			try {
				const [record] = await db
					.insert(immunization)
					.values({
						id: crypto.randomUUID(),
						recordId: crypto.randomUUID(),
						clinicId: context.clinicId ?? "",
						patientId: imm.patientId,
						vaccine: imm.vaccineName,
						date: input.administrationDate,
						dose: imm.dose,
						lotNumber: imm.lotNumber,
						administeredByStaffId: input.administeredByStaffId,
						notes: imm.notes,
						isDeleted: false
					})
					.returning();
				if (record) {
					results.push(record);
				}
			} catch (error) {
				errors.push({
					patientId: imm.patientId,
					vaccineName: imm.vaccineName,
					error: error instanceof Error ? error.message : String(error)
				});
			}
		}

		return {
			successful: results,
			failed: errors,
			totalSuccess: results.length,
			totalFailed: errors.length
		};
	});

// Get immunization schedule for patient with comprehensive age calculation
export const getPatientImmunizationSchedule = protectedProcedure
	.input(
		z.object({
			patientId: z.string(),
			includePastDue: z.boolean().default(true)
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		// Get patient data with demographics
		const patientData = await db.query.patient.findFirst({
			where: { id: input.patientId },
			with: {
				immunizations: true
			}
		});

		if (!patientData?.immunizations) {
			throw new Error("Patient not found");
		}

		const ageInDays = calculateAgeInDays(patientData.dateOfBirth || new Date());
		const ageInMonths = Math.floor(ageInDays / 30.44);
		const ageInYears = Math.floor(ageInMonths / 12);

		// Get due vaccines based on age
		const allVaccines = await db.query.vaccineSchedule.findMany({
			where: { isDeleted: false },
			orderBy: { ageInDaysMin: "asc" }
		});

		// Get administered vaccines
		const administered = patientData.immunizations.filter(imm => !imm.isDeleted);

		// Create a map of administered vaccines by name
		const administeredMap = new Map<string, ImmunizationRecord[]>();
		for (const admin of administered) {
			if (!administeredMap.has(admin.vaccine)) {
				administeredMap.set(admin.vaccine, []);
			}
			administeredMap.get(admin.vaccine)?.push(admin);
		}

		// Calculate due and upcoming vaccines
		const dueVaccines: (VaccineScheduleRecord & {
			administeredRecords: ImmunizationRecord[];
			completedDoses: number;
			totalRequiredDoses: number;
			nextDoseNumber: number;
			status: ImmunizationStatus;
		})[] = [];
		const upcomingVaccines: (VaccineScheduleRecord & {
			eligibleDate: Date;
			daysUntilEligible: number;
		})[] = [];
		const completedVaccines: (VaccineScheduleRecord & {
			administeredRecords: ImmunizationRecord[];
			completedDoses: number;
			totalRequiredDoses: number;
			status: ImmunizationStatus;
		})[] = [];
		const overdueVaccines: (VaccineScheduleRecord & {
			administeredRecords: ImmunizationRecord[];
			completedDoses: number;
			totalRequiredDoses: number;
			status: ImmunizationStatus;
			nextDoseNumber?: number;
		})[] = [];

		for (const vaccine of allVaccines) {
			const adminRecords = administeredMap.get(vaccine.vaccineName) ?? [];
			const completedDoses = adminRecords.length;
			const totalRequiredDoses = (vaccine.totalDoses ?? vaccine.dosesRequired) || 1;
			const isComplete = completedDoses >= totalRequiredDoses;

			// Check if vaccine is age-appropriate
			const minAgeDays = vaccine.ageInDaysMin ?? 0;
			const maxAgeDays = vaccine.ageInDaysMax ?? Number.POSITIVE_INFINITY;
			const isAgeAppropriate = ageInDays >= minAgeDays && ageInDays <= maxAgeDays;

			if (isComplete) {
				completedVaccines.push({
					...vaccine,
					dosesRequired: totalRequiredDoses,
					administeredRecords: adminRecords,
					completedDoses,
					totalRequiredDoses,
					status: "COMPLETED"
				});
			} else if (isAgeAppropriate) {
				const nextDoseNumber = completedDoses + 1;
				const isOverdue = adminRecords.length === 0 && ageInDays > maxAgeDays;

				const vaccineData = {
					...vaccine,
					dosesRequired: totalRequiredDoses,
					administeredRecords: adminRecords,
					completedDoses,
					totalRequiredDoses,
					nextDoseNumber,
					status: (isOverdue ? "OVERDUE" : "PENDING") as ImmunizationStatus
				};

				if (isOverdue && input.includePastDue) {
					overdueVaccines.push(vaccineData);
				} else if (!isOverdue) {
					dueVaccines.push(vaccineData);
				}
			} else if (ageInDays < minAgeDays) {
				upcomingVaccines.push({
					...vaccine,
					dosesRequired: totalRequiredDoses,
					eligibleDate: new Date(Date.now() + (minAgeDays - ageInDays) * 24 * 60 * 60 * 1000),
					daysUntilEligible: minAgeDays - ageInDays
				});
			} else if (ageInDays > maxAgeDays && !isComplete && input.includePastDue) {
				overdueVaccines.push({
					...vaccine,
					dosesRequired: totalRequiredDoses,
					administeredRecords: adminRecords,
					completedDoses,
					totalRequiredDoses,
					status: "OVERDUE"
				});
			}
		}

		// Get catch-up recommendations
		const catchUpRecommendations = generateCatchUpSchedule(allVaccines as VaccineScheduleRecord[], administeredMap);

		return {
			patient: {
				id: patientData.id,
				name: `${patientData.firstName} ${patientData.lastName}`,
				dateOfBirth: patientData.dateOfBirth,
				age: {
					years: ageInYears,
					months: ageInMonths,
					days: ageInDays
				}
			},
			schedule: {
				due: dueVaccines,
				upcoming: upcomingVaccines,
				completed: completedVaccines,
				overdue: overdueVaccines
			},
			catchUpSchedule: catchUpRecommendations,
			summary: {
				totalDue: dueVaccines.length,
				totalCompleted: completedVaccines.length,
				totalOverdue: overdueVaccines.length,
				totalUpcoming: upcomingVaccines.length,
				overallCompliance:
					allVaccines.length > 0 ? Math.round((completedVaccines.length / allVaccines.length) * 100) : 0
			}
		};
	});

// Generate catch-up immunization schedule
function generateCatchUpSchedule(
	allVaccines: VaccineScheduleRecord[],
	administeredMap: Map<string, ImmunizationRecord[]>
): CatchUpRecommendation[] {
	const catchUpSchedule: CatchUpRecommendation[] = [];
	const currentDate = new Date();

	for (const vaccine of allVaccines) {
		const adminRecords = administeredMap.get(vaccine.vaccineName) ?? [];
		const completedDoses = adminRecords.length;
		const totalRequiredDoses = (vaccine.totalDoses ?? vaccine.dosesRequired) || 1;

		if (completedDoses < totalRequiredDoses) {
			// Calculate accelerated schedule for catch-up
			const missingDoses = totalRequiredDoses - completedDoses;
			const recommendedInterval = vaccine.minimumInterval ?? 28; // Default 4 weeks
			const startDate = new Date(currentDate);

			const catchUpDoses: CatchUpDose[] = [];
			for (let i = 0; i < missingDoses; i++) {
				catchUpDoses.push({
					doseNumber: completedDoses + i + 1,
					recommendedDate: new Date(startDate.getTime() + i * recommendedInterval * 24 * 60 * 60 * 1000),
					vaccineName: vaccine.vaccineName
				});
			}

			catchUpSchedule.push({
				vaccineName: vaccine.vaccineName,
				missingDoses,
				catchUpDoses,
				priority: "normal" as const,
				notes: vaccine.description ?? "Follow standard catch-up schedule"
			});
		}
	}

	return catchUpSchedule.sort((a, b) => {
		const priorityOrder: Record<string, number> = {
			high: 1,
			medium: 2,
			normal: 3,
			low: 4
		};
		return (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3);
	});
}

// Record adverse event for immunization
export const recordAdverseEvent = protectedProcedure
	.input(
		z.object({
			immunizationId: z.string(),
			patientId: z.string(),
			vaccineName: z.string(),
			eventType: z.enum(["allergic_reaction", "fever", "pain", "swelling", "other"]),
			severity: z.enum(["MILD", "MODERATE", "SEVERE", "CRITICAL"]),
			dateReported: z.date(),
			description: z.string(),
			outcome: z.string().optional(),
			treatment: z.string().optional(),
			reportedByStaffId: z.string().optional()
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		const [event] = await db
			.insert(adverseEvent)
			.values({
				id: crypto.randomUUID(),
				immunizationId: input.immunizationId,
				patientId: input.patientId,
				vaccineName: input.vaccineName,
				eventType: input.eventType,
				severity: input.severity,
				description: input.description,
				outcome: input.outcome,
				treatment: input.treatment,
				dateReported: input.dateReported,
				reportedByStaffId: input.reportedByStaffId
			})
			.returning();

		return event;
	});

// Get immunization history with adverse events
export const getImmunizationHistory = protectedProcedure
	.input(
		z.object({
			patientId: z.string(),
			startDate: z.date().optional(),
			endDate: z.date().optional(),
			vaccineTypes: z.array(z.string()).optional()
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		const conditions = [eq(immunization.patientId, input.patientId), eq(immunization.isDeleted, false)];

		if (input.startDate && input.endDate) {
			conditions.push(between(immunization.date, input.startDate, input.endDate));
		} else if (input.startDate) {
			conditions.push(gte(immunization.date, input.startDate));
		} else if (input.endDate) {
			conditions.push(lte(immunization.date, input.endDate));
		}

		if (input.vaccineTypes && input.vaccineTypes.length > 0) {
			conditions.push(inArray(immunization.vaccine, input.vaccineTypes));
		}

		const rqbWhere: Record<string, unknown> = {
			patientId: input.patientId,
			isDeleted: false
		};

		if (input.startDate || input.endDate) {
			rqbWhere.date = {
				...(input.startDate && { gte: input.startDate }),
				...(input.endDate && { lte: input.endDate })
			};
		}

		if (input.vaccineTypes && input.vaccineTypes.length > 0) {
			rqbWhere.vaccine = { in: input.vaccineTypes };
		}

		const immunizations = await db.query.immunization.findMany({
			where: rqbWhere,
			with: {
				administeredBy: {
					columns: {
						id: true,
						name: true
					}
				},
				patient: true
			},
			orderBy: { date: "desc" }
		});

		// Generate immunization certificate data
		const certificate = generateImmunizationCertificate(immunizations as ImmunizationWithRelations[]);

		return {
			immunizations,
			certificate,
			compliance: calculateComplianceMetrics(immunizations as ImmunizationRecord[])
		};
	});

// Generate immunization certificate
function generateImmunizationCertificate(immunizations: ImmunizationWithRelations[]) {
	const isFullyImmunized = immunizations.length >= 10; // Threshold for fully immunized child

	return {
		isFullyImmunized,
		certificateNumber: `IMM-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
		generatedDate: new Date(),
		immunizations: immunizations.map(imm => ({
			vaccine: imm.vaccine,
			date: imm.date,
			dose: imm.dose,
			administeredBy: imm.administeredBy?.name ?? "Unknown",
			lotNumber: imm.lotNumber ?? "N/A"
		}))
	};
}

// Calculate compliance metrics
function calculateComplianceMetrics(immunizations: ImmunizationRecord[]) {
	const vaccinesByType = new Map<string, ImmunizationRecord[]>();

	for (const imm of immunizations) {
		let list = vaccinesByType.get(imm.vaccine);
		if (!list) {
			list = [];
			vaccinesByType.set(imm.vaccine, list);
		}
		list.push(imm);
	}

	return {
		totalVaccines: immunizations.length,
		uniqueVaccines: vaccinesByType.size,
		completenessScore: Math.min(100, (immunizations.length / 15) * 100)
	};
}

// Generate immunization reminders
export const generateImmunizationReminders = protectedProcedure
	.input(
		z.object({
			clinicId: z.string(),
			reminderDays: z.number().default(7)
		})
	)
	.output(
		z.array(
			z.object({
				patientId: z.string(),
				patientName: z.string(),
				phone: z.string().nullable(),
				email: z.string().nullable(),
				dueVaccines: z.array(z.any()),
				overdueVaccines: z.array(z.any()),
				reminderDate: z.date()
			})
		)
	)
	.handler(async ({ input }) => {
		// Fetch only active patients in the specific clinic
		const patients_data = await db.query.patient.findMany({
			where: {
				clinicId: input.clinicId,
				isActive: true,
				isDeleted: false
			}
		});

		type ScheduleResult = Awaited<ReturnType<typeof getPatientImmunizationScheduleLogic>>;
		const reminders: {
			patientId: string;
			patientName: string;
			phone: string | null;
			email: string | null;
			dueVaccines: ScheduleResult["due"];
			overdueVaccines: ScheduleResult["overdue"];
			reminderDate: Date;
		}[] = [];

		for (const p of patients_data) {
			const schedule = await getPatientImmunizationScheduleLogic({
				patientId: p.id,
				db
			});

			const hasDue = schedule.due.length > 0;
			const hasOverdue = schedule.overdue.length > 0;

			if (hasDue || hasOverdue) {
				reminders.push({
					patientId: p.id,
					patientName: `${p.firstName} ${p.lastName}`,
					phone: p.phone,
					email: p.email,
					dueVaccines: schedule.due,
					overdueVaccines: schedule.overdue,
					reminderDate: new Date()
				});
			}
		}

		return reminders;
	});

// Export bulk immunization data for reporting
export const exportImmunizationData = protectedProcedure
	.input(
		z.object({
			startDate: z.date(),
			endDate: z.date(),
			clinicId: z.string(),
			format: z.enum(["json", "csv"]).default("json")
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		const immunizations_data = await db.query.immunization.findMany({
			where: {
				clinicId: input.clinicId,
				isDeleted: false,
				AND: [{ date: { gte: input.startDate } }, { date: { lte: input.endDate } }]
			},
			with: {
				patient: {
					columns: {
						id: true,
						firstName: true,
						lastName: true
					}
				},
				administeredBy: {
					columns: {
						id: true,
						name: true
					}
				}
			}
		});

		// Generate statistics
		const stats = {
			totalImmunizations: immunizations_data.length,
			uniquePatients: new Set(immunizations_data.map(i => i.patientId)).size,
			vaccinesByType: {} as Record<string, number>,
			adverseEvents: 0,
			coverageRate: 0
		};

		for (const imm of immunizations_data) {
			const vaccineName = imm.vaccine;
			stats.vaccinesByType[vaccineName] = (stats.vaccinesByType[vaccineName] ?? 0) + 1;
		}

		if (input.format === "csv") {
			const csvRows = [
				["Date", "Patient Name", "Vaccine", "Dose", "Lot Number", "Administered By", "Adverse Event"],
				...immunizations_data.map(imm => [
					imm.date.toISOString(),
					`${imm.patient?.firstName} ${imm.patient?.lastName}`,
					imm.vaccine,
					imm.dose,
					imm.lotNumber ?? "",
					"No"
				])
			];
			return { csv: csvRows.map(row => row.join(",")).join("\n"), stats };
		}

		return { data: immunizations_data, stats };
	});

// Get vaccine inventory status
export const getVaccineInventory = protectedProcedure
	.input(
		z.object({
			clinicId: z.string(),
			includeExpired: z.boolean().default(false)
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		const rqbWhere: Record<string, unknown> = {
			clinicId: input.clinicId
		};

		if (!input.includeExpired) {
			rqbWhere.expirationDate = gte(vaccineInventory.expirationDate, new Date());
		}

		const inventory = await db.query.vaccineInventory.findMany({
			where: rqbWhere,
			orderBy: { createdAt: "desc" }
		});

		const lowStock = inventory.filter(item => item.quantity < 10);
		const expired = inventory.filter(item => item.expirationDate && new Date(item.expirationDate) < new Date());

		return {
			inventory,
			summary: {
				totalItems: inventory.length,
				totalDoses: inventory.reduce((sum, item) => sum + item.quantity, 0),
				lowStockItems: lowStock.length,
				expiredItems: expired.length
			},
			lowStock,
			expired
		};
	});

// Update vaccine inventory
export const updateVaccineInventory = protectedProcedure
	.input(
		z.object({
			id: z.string(),
			quantity: z.number().min(0),
			lotNumber: z.string().optional(),
			expirationDate: z.date().optional()
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		const [updated] = await db
			.update(vaccineInventory)
			.set({
				quantity: input.quantity,
				lotNumber: input.lotNumber,
				expirationDate: input.expirationDate,
				updatedAt: new Date()
			})
			.where(eq(vaccineInventory.id, input.id))
			.returning();

		return updated;
	});
