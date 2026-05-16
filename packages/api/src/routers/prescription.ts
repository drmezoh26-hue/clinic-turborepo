// src/server/routers/prescription.router.ts

import { db } from "@clinic/db";
import { drug, medicationDispense, prescribedItem, prescription, prescriptionLog } from "@clinic/db/schema";
import { generateId } from "better-auth";
import { and, eq, type InferInsertModel, type InferSelectModel, sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import {
	calculateAdherenceMetrics,
	calculateDaysSupply,
	calculateExpectedDoses,
	calculateRefillInterval,
	generateAdherenceRecommendations,
	getAdherenceStatus,
	groupByDoctor,
	groupByDrug,
	groupByMonth
} from "../utils/drug";

// type Patient = InferSelectModel<typeof patient>;

// Types
const PrescriptionItemSchema = z.object({
	drugId: z.string(),
	dosageValue: z.number(),
	dosageUnit: z.string(),
	frequency: z.string(),
	duration: z.string(),
	instructions: z.string().optional(),
	route: z.string().optional(),
	quantity: z.number().optional(),
	refills: z.number().default(0),
	notes: z.string().optional()
});

// Create prescription with drug interaction checking
export const createPrescription = protectedProcedure
	.input(
		z.object({
			medicalRecordId: z.string(),
			patientId: z.string(),
			doctorId: z.string(),
			encounterId: z.string(),
			items: z.array(PrescriptionItemSchema),
			notes: z.string().optional(),
			validUntil: z.date().optional()
		})
	)
	.output(
		z.object({
			id: z.string(),
			medicalRecordId: z.string(),
			patientId: z.string(),
			doctorId: z.string().nullable(),
			encounterId: z.string(),
			clinicId: z.string().nullable(),
			status: z.enum(prescription.status.enumValues),
			items: z.array(z.any()),
			interactions: z.array(z.any()),
			doseCalculations: z.array(z.any()),
			warnings: z.array(z.string())
		})
	)
	.handler(async ({ input, context }) => {
		const prescriptionId = generateId();

		// Get patient details for dose calculation
		const patientData = await context.db.query.patient.findFirst({
			where: { id: input.patientId ?? "" }
		});
		const patientGrowthData = await context.db.query.growthRecord.findMany({
			where: {
				patientId: input.patientId ?? "",
				recordedAt: { lte: new Date() }
			},
			orderBy: { recordedAt: "desc" },
			limit: 1
		});

		const growthRecordData = patientGrowthData[0];
		let weight = 0;
		if (growthRecordData) {
			weight = growthRecordData.weight ?? 0;
		}

		if (!patientData) {
			throw new Error("Patient not found");
		}

		// Calculate patient age in days for dosing
		const patientAgeInDays = Math.floor(
			(Date.now() - new Date(patientData.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24)
		);

		// Check for drug interactions and allergies
		const drugIds = input.items.map(item => item.drugId);
		const drugsData = await context.db.query.drug.findMany({
			where: { id: { in: drugIds } }
		});

		const drugMap = new Map(drugsData.map(d => [d.id, d]));

		// Check for potential interactions
		const interactions: Array<{
			drug1: string | undefined;
			drug2: string | undefined;
			severity: "moderate" | "high";
			recommendation: string;
		}> = [];
		for (let i = 0; i < input.items.length; i++) {
			for (let j = i + 1; j < input.items.length; j++) {
				const drug1 = drugMap.get(input.items[i]?.drugId ?? "");
				const drug2 = drugMap.get(input.items[j]?.drugId ?? "");
				if (
					drug1?.interactions?.includes(drug2?.name ?? "") ||
					drug2?.interactions?.includes(drug1?.name ?? "")
				) {
					interactions.push({
						drug1: drug1?.name,
						drug2: drug2?.name,
						severity: "moderate",
						recommendation: "Monitor patient closely for adverse effects"
					});
				}
			}
		}

		// Calculate doses based on patient weight and age
		const calculatedDoses: Array<{
			drugId: string;
			drugName: string | undefined;
			prescribedDose: number;
			recommendedDose: number;
			difference: number;
			warning?: string;
		}> = [];
		for (const item of input.items) {
			const guidelines = await context.db.query.doseGuideline.findMany({
				where: {
					drugId: item.drugId,
					AND: [
						{ postNatalAgeDaysMin: { lte: patientAgeInDays } },
						{ postNatalAgeDaysMax: { gte: patientAgeInDays } }
					]
				}
			});

			if (guidelines.length > 0 && weight) {
				const guideline = guidelines[0];
				const calculatedDose = (guideline?.minDosePerKg ?? 0) * weight;
				calculatedDoses.push({
					drugId: item.drugId,
					drugName: drugMap.get(item.drugId)?.name,
					prescribedDose: item.dosageValue,
					recommendedDose: calculatedDose,
					difference: item.dosageValue - calculatedDose,
					warning:
						Math.abs(item.dosageValue - calculatedDose) > calculatedDose * 0.2
							? "Dose deviates significantly from recommended range"
							: undefined
				});
			}
		}

		// Create prescription
		const [newPrescription] = await context.db
			.insert(prescription)
			.values({
				id: prescriptionId,
				medicalRecordId: input.medicalRecordId,
				patientId: input.patientId,
				doctorId: input.doctorId,
				encounterId: input.encounterId,
				clinicId: context.clinicId,
				instructions: input.notes,
				endDate: input.validUntil ?? new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days default
				status: "active"
			})
			.returning();

		// Create prescribed items
		const prescribedItems = await Promise.all(
			input.items.map(async item => {
				const [prescribed] = await context.db
					.insert(prescribedItem)
					.values({
						id: generateId(),
						clinicId: context.clinicId ?? "",
						prescriptionId,
						drugId: item.drugId,
						dosageValue: item.dosageValue,
						dosageUnit: item.dosageUnit,
						frequency: item.frequency as InferInsertModel<typeof prescribedItem>["frequency"],
						duration: item.duration,
						instructions: item.instructions ?? "",
						drugRoute: (item.route ?? "ORAL") as InferInsertModel<typeof prescribedItem>["drugRoute"]
					})
					.returning();
				return prescribed;
			})
		);

		// Log prescription creation
		await db.insert(prescriptionLog).values({
			id: generateId(),
			prescriptionId,
			action: "created",
			performedBy: context.user?.id ?? "system",
			details: JSON.stringify({ interactions, calculatedDoses }),
			createdAt: new Date()
		});

		if (!newPrescription) {
			throw new Error("Failed to create prescription");
		}

		return {
			id: newPrescription.id,
			medicalRecordId: newPrescription.medicalRecordId,
			patientId: newPrescription.patientId,
			doctorId: newPrescription.doctorId,
			encounterId: newPrescription.encounterId,
			clinicId: newPrescription.clinicId,
			status: newPrescription.status,
			items: prescribedItems.filter(Boolean),
			interactions,
			doseCalculations: calculatedDoses,
			warnings: calculatedDoses.map(d => d.warning).filter((w): w is string => !!w)
		};
	});

// Get prescription by ID with full details
export const getPrescription = protectedProcedure
	.input(z.object({ id: z.string() }))
	.output(z.any())
	.handler(async ({ input, context }) => {
		const result = await db.query.prescription.findFirst({
			where: { id: input.id, clinicId: context.clinicId },
			with: {
				prescribedItems: {
					with: {
						drug: true
						// dispenses: {
						//   orderBy: (dispenses, { desc }) => [desc(dispenses.dispensedAt)],
						// },
					}
				},
				doctor: {
					with: {
						user: true
					}
				},
				patient: {
					with: {
						user: true
					}
				},
				medicalRecord: true
				// logs: {
				//   orderBy: (logs, { desc }) => [desc(logs.createdAt)],
				// },
			}
		});

		if (!result) {
			throw new Error("Prescription not found");
		}

		// Calculate adherence metrics
		const adherenceMetrics = calculateAdherenceMetrics(result.prescribedItems);

		return {
			...result,
			adherenceMetrics,
			isExpired: result.endDate && new Date(result.endDate) < new Date(),
			daysRemaining: result.endDate
				? Math.ceil((new Date(result.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
				: null
		};
	});

// Types
type PrescriptionWithRelations = NonNullable<
	Awaited<
		ReturnType<
			typeof db.query.prescription.findFirst<{
				with: { prescribedItems: true };
			}>
		>
	>
>;

type EnhancedPrescription = Omit<PrescriptionWithRelations, "prescribedItems"> & {
	items: EnhancedPrescribedItem[];
};

type EnhancedPrescribedItem = PrescriptionWithRelations["prescribedItems"][number] & {
	refillsRemaining: number;
	daysSupply: number;
	isDueForRefill: boolean;
};

// Helper to enhance prescriptions with refill status
function enhancePrescriptionsWithRefillStatus(prescriptions: PrescriptionWithRelations[]): EnhancedPrescription[] {
	const now = Date.now();

	return prescriptions.map(prescription => ({
		...prescription,
		items: prescription.prescribedItems.map(item => {
			const refillsRemaining = item.refillsRemaining ?? 0;
			const daysSupply = calculateDaysSupply(item);
			const refillInterval = calculateRefillInterval(item);

			let isDueForRefill = false;
			if (refillsRemaining > 0) {
				if (item.lastRefillDate) {
					const lastRefillTime = new Date(item.lastRefillDate).getTime();
					isDueForRefill = lastRefillTime < now - refillInterval;
				} else {
					isDueForRefill = true;
				}
			}

			return {
				...item,
				refillsRemaining,
				daysSupply,
				isDueForRefill
			};
		})
	}));
}

// Clean procedure implementation
export const getPatientActivePrescriptions = protectedProcedure
	.input(
		z.object({
			patientId: z.string(),
			includeExpired: z.boolean().default(false)
		})
	)
	.output(z.array(z.any()))
	.handler(async ({ input, context }) => {
		const prescriptions = await db.query.prescription.findMany({
			where: {
				patientId: input.patientId,
				clinicId: context.clinicId ?? undefined,
				...(input.includeExpired
					? {}
					: {
							status: "active",
							OR: [{ endDate: { gt: new Date() } }, { RAW: table => sql`${table.endDate} IS NULL` }]
						})
			},
			with: {
				prescribedItems: {
					with: {
						drug: true,
						dispenses: {
							orderBy: { dispensedAt: "desc" },
							limit: 10 // Optional: limit to recent dispenses
						}
					}
				},
				doctor: {
					with: {
						user: true
					}
				}
			},
			orderBy: { issuedDate: "desc" }
		});

		return enhancePrescriptionsWithRefillStatus(prescriptions);
	});
// Dispense medication
export const dispenseMedication = protectedProcedure
	.input(
		z.object({
			prescribedItemId: z.string(),
			quantityDispensed: z.number(),
			lotNumber: z.string().optional(),
			expirationDate: z.date().optional(),
			pharmacistId: z.string(),
			notes: z.string().optional()
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		// Get prescribed item
		const prescribedItemData = await db.query.prescribedItem.findFirst({
			where: { id: input.prescribedItemId },
			with: {
				prescription: true,
				dispenses: true
			}
		});

		if (!prescribedItemData) {
			throw new Error("Prescribed item not found");
		}

		if (
			(prescribedItemData.refillsRemaining ?? 0) <= 0 &&
			prescribedItemData.expiresAt &&
			new Date(prescribedItemData.expiresAt) < new Date()
		) {
			throw new Error("Prescription has expired");
		}

		// Create dispense record
		const [dispense] = await db
			.insert(medicationDispense)
			.values({
				id: crypto.randomUUID(),
				prescribedItemId: input.prescribedItemId,
				prescriptionId: prescribedItemData.prescriptionId,
				quantityDispensed: input.quantityDispensed,
				lotNumber: input.lotNumber,
				expirationDate: input.expirationDate,
				dispensedBy: input.pharmacistId,
				dispensedAt: new Date(),
				notes: input.notes,
				createdAt: new Date()
			})
			.returning();

		// Update refills remaining
		const newRefillsRemaining = (prescribedItemData.refillsRemaining ?? 0) - 1;
		await db
			.update(prescribedItem)
			.set({
				refillsRemaining: newRefillsRemaining,
				lastRefillDate: new Date(),
				updatedAt: new Date()
			})
			.where(eq(prescribedItem.id, input.prescribedItemId));

		// Update prescription status if no refills left
		if (newRefillsRemaining === 0) {
			const allItems = await db.query.prescribedItem.findMany({
				where: { prescriptionId: prescribedItemData.prescriptionId }
			});

			const allDepleted = allItems.every(item => item.refillsRemaining === 0);
			if (allDepleted) {
				await db
					.update(prescription)
					.set({ status: "completed" })
					.where(eq(prescription.id, prescribedItemData.prescriptionId));
			}
		}

		return dispense;
	});

// Renew prescription
export const renewPrescription = protectedProcedure
	.input(
		z.object({
			prescriptionId: z.string(),
			renewForDays: z.number().default(30),
			doctorNotes: z.string().optional()
		})
	)
	.output(z.any())
	.handler(async ({ input, context }) => {
		// Get original prescription
		const originalPrescription = await db.query.prescription.findFirst({
			where: { id: input.prescriptionId, clinicId: context.clinicId },
			with: {
				prescribedItems: {
					with: {
						drug: true
					}
				}
			}
		});

		if (!originalPrescription) {
			throw new Error("Prescription not found");
		}

		// Create renewal prescription
		const newPrescriptionId = crypto.randomUUID();
		const newValidUntil = new Date();
		newValidUntil.setDate(newValidUntil.getDate() + input.renewForDays);

		const [newPrescription] = await db
			.insert(prescription)
			.values({
				id: newPrescriptionId,
				medicalRecordId: originalPrescription.medicalRecordId,
				patientId: originalPrescription.patientId,
				doctorId: originalPrescription.doctorId,
				encounterId: originalPrescription.encounterId,
				clinicId: context.clinicId,
				instructions: `Renewal of prescription ${originalPrescription.id}. ${input.doctorNotes ?? ""}`,
				endDate: newValidUntil,
				status: "active",
				renewedFromId: originalPrescription.id
			})
			.returning();

		// Copy prescribed items with new refills
		const newItems = await Promise.all(
			originalPrescription.prescribedItems.map(async item => {
				const [newItem] = await db
					.insert(prescribedItem)
					.values({
						id: generateId(),
						clinicId: context.clinicId ?? "",
						prescriptionId: newPrescriptionId,
						drugId: item.drugId,
						dosageValue: item.dosageValue,
						dosageUnit: item.dosageUnit,
						frequency: item.frequency,
						duration: `${input.renewForDays} days`,
						instructions: item.instructions,
						drugRoute: item.drugRoute,
						refillsRemaining: item.totalRefills,
						totalRefills: item.totalRefills
					})
					.returning();
				return newItem;
			})
		);

		return {
			...newPrescription,
			items: newItems,
			originalPrescriptionId: originalPrescription.id
		};
	});

// Get medication adherence report
export const getMedicationAdherence = protectedProcedure
	.input(
		z.object({
			patientId: z.string(),
			startDate: z.date(),
			endDate: z.date()
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		const prescriptions = await db.query.prescription.findMany({
			where: {
				patientId: input.patientId,
				issuedDate: {
					gte: input.startDate,
					lte: input.endDate
				}
			},
			with: {
				prescribedItems: {
					with: {
						drug: true,
						dispenses: true
					}
				}
			}
		});

		const adherenceData: Array<{
			drugId: string;
			drugName: string | undefined;
			prescribedDosage: string;
			expectedDoses: number;
			adherenceRate: number;
			status: string;
			lastDispensed: Date | null | undefined;
			refillsRemaining: number | null;
		}> = [];
		for (const prescription of prescriptions) {
			for (const item of prescription.prescribedItems) {
				const expectedDoses = calculateExpectedDoses(
					item,
					prescription.issuedDate,
					prescription.endDate ?? new Date()
				);

				const dispensedDoses =
					item.dispenses?.reduce(
						(sum, dispense) => sum + dispense.quantityDispensed / (item.dosageValue || 1),
						0
					) || 0;

				const adherenceRate = expectedDoses > 0 ? (dispensedDoses / expectedDoses) * 100 : 0;

				adherenceData.push({
					drugId: item.drugId,
					drugName: item.drug?.name,
					prescribedDosage: `${item.dosageValue} ${item.dosageUnit} ${item.frequency}`,
					expectedDoses,
					adherenceRate,
					status: getAdherenceStatus(adherenceRate),
					lastDispensed: item.lastRefillDate,
					refillsRemaining: item.refillsRemaining
				});
			}
		}

		// const overallAdherence =
		// adherenceData.reduce((sum, data) /=> sum + data.adherenceRate, 0) / adherenceData.length;

		return {
			patientId: input.patientId,
			period: { startDate: input.startDate, endDate: input.endDate },
			medications: adherenceData,
			// overallAdherence,
			// status: getAdherenceStatus(overallAdherence),
			recommendations: generateAdherenceRecommendations(adherenceData)
		};
	});

// Drug interaction checker
export const checkDrugInteractions = protectedProcedure
	.input(
		z.object({
			drugIds: z.array(z.string()),
			patientId: z.string().optional()
		})
	)
	.output(z.any())
	.handler(async ({ context, input }) => {
		const drugsData = await db.query.drug.findMany({
			where: { id: { in: input.drugIds } }
		});

		const interactions: Array<{
			severity: "moderate" | "high";
			drugs: (string | null | undefined)[];
			description: string;
			recommendation: string;
		}> = [];
		const drugMap = new Map(drugsData.map(d => [d.id, d]));

		// Check pairwise interactions
		for (let i = 0; i < input.drugIds.length; i++) {
			for (let j = i + 1; j < input.drugIds.length; j++) {
				const drug1 = drugMap.get(input.drugIds[i] ?? "");
				const drug2 = drugMap.get(input.drugIds[j] ?? "");

				if (
					drug1?.interactions?.includes(drug2?.name ?? "") ||
					drug2?.interactions?.includes(drug1?.name ?? "")
				) {
					interactions.push({
						severity: "moderate",
						drugs: [drug1?.name, drug2?.name],
						description: `Potential interaction between ${drug1?.name} and ${drug2?.name}`,
						recommendation: "Monitor patient closely"
					});
				}
			}
		}

		// Check patient allergies if patientId provided
		let allergies: string[] = [];
		if (input.patientId) {
			const patientData = await context.db.query.patient.findFirst({
				where: { id: input.patientId },
				columns: { allergies: true }
			});

			if (patientData?.allergies) {
				allergies = patientData.allergies.split(",").map(a => a.trim());
				for (const drug of drugsData) {
					if (
						allergies.some(
							allergy =>
								drug.name?.toLowerCase().includes(allergy.toLowerCase()) ||
								drug.genericName?.toLowerCase().includes(allergy.toLowerCase())
						)
					) {
						interactions.push({
							severity: "high",
							drugs: [drug.name],
							description: `Patient has allergy to ${drug.name} or its class`,
							recommendation: "Do not prescribe - alternative medication required"
						});
					}
				}
			}
		}

		return {
			drugs: drugsData,
			interactions,
			hasSevereInteractions: interactions.some(i => i.severity === "high"),
			recommendation:
				interactions.length === 0
					? "No significant interactions detected"
					: "Consult drug interaction database before prescribing"
		};
	});
type Drug = InferSelectModel<typeof drug>;

type ListDrugsResponse = {
	drugs: Drug[];
	pagination: {
		limit: number;
		offset: number;
		total: number;
		hasMore: boolean;
	};
};

// List drugs with pagination and filtering
export const listDrugs = protectedProcedure
	.input(
		z.object({
			search: z.string().optional(),
			category: z.string().optional(),
			limit: z.number().default(50),
			offset: z.number().default(0)
		})
	)
	.output(
		z.object({
			drugs: z.array(z.any()), // Replace z.any() with your actual Drug schema
			pagination: z.object({
				limit: z.number(),
				offset: z.number(),
				total: z.number(),
				hasMore: z.boolean()
			})
		})
	)
	.handler(async ({ input }): Promise<ListDrugsResponse> => {
		const { search, category, limit, offset } = input;

		// ✅ Build v2 where object with proper typing
		let where: Record<string, unknown> | undefined;

		if (search || category) {
			where = {};

			if (search) {
				// Use RAW for OR conditions with LIKE
				where.RAW = (table: { name: string; genericName: string; brandName: string }) => sql`
					${table.name} LIKE ${`%${search}%`} OR
					${table.genericName} LIKE ${`%${search}%`} OR
					${table.brandName} LIKE ${`%${search}%`}
				`;
			}

			if (category) {
				// If we already have a RAW property, we need to combine with AND
				if (where.RAW) {
					const searchRaw = where.RAW;
					where = {
						AND: [{ RAW: searchRaw }, { contraindications: category }]
					};
				} else {
					where.contraindications = category;
				}
			}
		}

		// ✅ Use v2 object syntax for orderBy
		const drugsList = await db.query.drug.findMany({
			where,
			limit,
			offset,
			orderBy: { name: "asc" } // ✅ v2 object syntax
		});

		// ✅ Type-safe count query
		const [totalResult] = await db.select({ count: sql<number>`cast(count(*) as integer)` }).from(drug);
		// Note: In Drizzle v2 RQB, complex where logic for counts is often handled via core builder expressions

		const total = totalResult?.count ?? 0;

		return {
			drugs: drugsList,
			pagination: {
				limit,
				offset,
				total,
				hasMore: offset + limit < total
			}
		};
	});

// Update prescription status
export const updatePrescription = protectedProcedure
	.input(
		z.object({
			prescriptionId: z.string(),
			status: z.enum(["active", "completed", "cancelled", "expired", "on_hold"]),
			reason: z.string().optional()
		})
	)
	.output(z.any())
	.handler(async ({ input, context }) => {
		const { prescriptionId, status, reason } = input;

		const updated = await db
			.update(prescription)
			.set({
				status,
				updatedAt: new Date(),
				...(status === "cancelled" && {
					cancelledAt: new Date(),
					cancellationReason: reason
				})
			})
			.where(and(eq(prescription.id, prescriptionId), eq(prescription.clinicId, context.clinicId ?? "")))
			.returning();

		// Log status change
		await db.insert(prescriptionLog).values({
			id: crypto.randomUUID(),
			prescriptionId,
			action: `status_changed_to_${status}`,
			performedBy: context.user?.id ?? "system",
			details: reason ?? "",
			createdAt: new Date()
		});

		return updated[0];
	});

// Get prescription analytics
export const getPrescriptionAnalytics = protectedProcedure
	.input(
		z.object({
			clinicId: z.string(),
			startDate: z.date(),
			endDate: z.date(),
			groupBy: z.enum(["doctor", "drug", "month"]).default("month")
		})
	)
	.output(z.any())
	.handler(async ({ input }) => {
		const prescriptions = await db.query.prescription.findMany({
			where: {
				clinicId: input.clinicId,
				issuedDate: {
					gte: input.startDate,
					lte: input.endDate
				}
			},
			with: {
				prescribedItems: {
					with: {
						drug: true
					}
				},
				doctor: true
			}
		});

		// biome-ignore lint/suspicious/noExplicitAny: <[ok]>
		let analytics: any = null;

		switch (input.groupBy) {
			case "doctor":
				analytics = groupByDoctor(prescriptions);
				break;
			case "drug":
				analytics = groupByDrug(prescriptions);
				break;
			case "month":
				analytics = groupByMonth(prescriptions);
				break;
			default:
				analytics = {};
				break;
		}

		return {
			period: { startDate: input.startDate, endDate: input.endDate },
			totalPrescriptions: prescriptions.length,
			totalItems: prescriptions.reduce((sum, p) => sum + p.prescribedItems.length, 0),
			activePrescriptions: prescriptions.filter(p => p.status === "active").length,
			completionRate: (prescriptions.filter(p => p.status === "completed").length / prescriptions.length) * 100,
			analytics
		};
	});
