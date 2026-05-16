// queries.ts
import { and, eq, sql } from "drizzle-orm";

import { db } from "."; // Your db instance
import { type AppointmentStatus, type Frequency, type PaymentMethod, type Status, schema } from "./schema";

// ============================================
// SER & QUOTA QUERIES
// ============================================

export const userQueries = {
	// Get user with all related data
	async getUserWithAllRelations(userId: string) {
		return await db.query.user.findFirst({
			where: { id: userId },
			with: {
				folders: {
					where: { parentId: undefined } // Get root folders only
				},
				clinicMemberships: {
					where: {
						userId
					}
				},
				doctorProfile: true,
				staffProfile: true,
				patientProfile: {
					with: {
						appointments: {
							where: { isDeleted: false },
							orderBy: { appointmentDate: "desc" },
							limit: 5
						}
					}
				},
				notifications: {
					where: { status: "unread" },
					orderBy: { createdAt: "desc" }
				}
			}
		});
	},

	// Update user quota
	async updateUserQuota(userId: string, data: Partial<typeof schema.userQuota.$inferInsert>) {
		return await db
			.update(schema.userQuota)
			.set({ ...data, updatedAt: new Date() })
			.where(eq(schema.userQuota.userId, userId))
			.returning();
	}
};

// ============================================
// CLINIC QUERIES
// ============================================

export const clinicQueries = {
	// Get clinic dashboard data
	async getClinicDashboard(clinicId: string) {
		const [clinic, stats, recentAppointments, topDoctors] = await Promise.all([
			db.query.clinic.findFirst({
				where: { id: clinicId, isDeleted: false }
				// with: {
				// 	setting: true,
				// 	members: {
				// 		with: {
				// 			user: true
				// 		}
				// 	}
				// }
			}),

			// Get clinic statistics
			db.transaction(async tx => {
				const [doctorCount, patientCount, appointmentCount, revenue] = await Promise.all([
					tx
						.select({ count: sql<number>`count(*)` })
						.from(schema.doctor)
						.where(and(eq(schema.doctor.clinicId, clinicId), eq(schema.doctor.isDeleted, false))),

					tx
						.select({ count: sql<number>`count(*)` })
						.from(schema.patient)
						.where(and(eq(schema.patient.clinicId, clinicId), eq(schema.patient.isDeleted, false))),

					tx
						.select({ count: sql<number>`count(*)` })
						.from(schema.appointment)
						.where(and(eq(schema.appointment.clinicId, clinicId), eq(schema.appointment.isDeleted, false))),

					tx
						.select({ total: sql<number>`sum(${schema.payment.amount})` })
						.from(schema.payment)
						.where(and(eq(schema.payment.clinicId, clinicId), eq(schema.payment.status, "PAID")))
				]);

				return {
					doctors: doctorCount[0]?.count ?? 0,
					patients: patientCount[0]?.count ?? 0,
					appointments: appointmentCount[0]?.count ?? 0,
					revenue: revenue[0]?.total ?? 0
				};
			}),

			// Recent appointments
			db.query.appointment.findMany({
				where: { clinicId, isDeleted: false },
				with: {
					patient: true,
					doctor: true
				},
				orderBy: { appointmentDate: "desc" },
				limit: 10
			}),

			// Top doctors by appointment count
			db.query.doctor.findMany({
				where: { clinicId, isDeleted: false },
				with: {
					appointments: {
						where: { isDeleted: false }
					}
				},
				limit: 5
			})
		]);

		return { clinic, stats, recentAppointments, topDoctors };
	},

	// Get clinic with all related data
	async getFullClinic(clinicId: string) {
		return await db.query.clinic.findFirst({
			where: { id: clinicId, isDeleted: false }
			// Relations for 'clinics' are currently commented out in relations.ts
			// with: {
			// 	setting: true
			// }
		});
	}
};

// ============================================
// DOCTOR QUERIES
// ============================================

export const doctorQueries = {
	// Get doctor availability
	async getDoctorAvailability(doctorId: string, date: Date) {
		const [workingDays, appointments] = await Promise.all([
			db.query.workingDay.findMany({
				where: { doctorId }
			}),

			db.query.appointment.findMany({
				where: {
					doctorId,
					appointmentDate: {
						gte: new Date(date.setHours(0, 0, 0, 0)),
						lte: new Date(date.setHours(23, 59, 59, 999))
					},
					isDeleted: false
				}
			})
		]);

		return { workingDays, appointments };
	},

	// Get doctor with patients and appointments
	async getDoctorWithSchedule(doctorId: string) {
		return await db.query.doctor.findFirst({
			where: { id: doctorId, isDeleted: false },
			with: {
				user: true,
				clinic: true,
				workingDays: true,
				appointments: {
					where: { isDeleted: false, appointmentDate: { gte: new Date() } },
					with: {
						patient: true,
						service: true
					},
					orderBy: { appointmentDate: "asc" }
				},
				medicalRecords: {
					with: {
						patient: true,
						encounters: true
					},
					orderBy: { createdAt: "desc" },
					limit: 20
				},
				prescriptions: {
					where: { status: "active" },
					with: {
						patient: true,
						prescribedItems: {
							with: {
								drug: true
							}
						}
					},
					orderBy: { issuedDate: "desc" }
				}
			}
		});
	},

	// Update doctor schedule
	async updateDoctorSchedule(doctorId: string, workingDays: (typeof schema.workingDay.$inferInsert)[]) {
		// Delete existing working days and insert new ones
		await db.transaction(async tx => {
			await tx.delete(schema.workingDay).where(eq(schema.workingDay.doctorId, doctorId));

			for (const day of workingDays) {
				await tx.insert(schema.workingDay).values({
					...day,
					doctorId,
					id: crypto.randomUUID()
				});
			}
		});
	}
};

// ============================================
// PATIENT QUERIES
// ============================================

export const patientQueries = {
	// Get patient full medical history
	async getPatientFullHistory(patientId: string) {
		return await db.query.patient.findFirst({
			where: { id: patientId, isDeleted: false },
			with: {
				user: true,
				clinic: true,
				guardians: {
					with: {
						user: true
					}
				},
				appointments: {
					where: { isDeleted: false },
					with: {
						doctor: true,
						service: true
					},
					orderBy: { appointmentDate: "desc" }
				},
				medicalRecords: {
					with: {
						doctor: true,
						encounters: true,
						vitalSigns: true,
						prescriptions: {
							with: {
								prescribedItems: {
									with: {
										drug: true
									}
								}
							}
						}
					},
					orderBy: { createdAt: "desc" }
				},
				encounters: {
					with: {
						doctor: true
					},
					orderBy: { date: "desc" }
				},
				vitalSigns: {
					orderBy: { recordedAt: "desc" },
					limit: 10
				},
				growthRecords: {
					orderBy: { date: "desc" }
				},
				immunizations: {
					with: {
						administeredBy: true
					},
					orderBy: { date: "desc" }
				},
				labTests: {
					with: {
						service: true
					},
					orderBy: { testDate: "desc" }
				},
				payments: {
					orderBy: { paymentDate: "desc" }
				},
				feedingLogs: {
					orderBy: { date: "desc" }
				},
				developmentalChecks: {
					orderBy: { checkDate: "desc" }
				}
			}
		});
	},

	// Get upcoming appointments for patient
	async getPatientUpcomingAppointments(patientId: string) {
		return await db.query.appointment.findMany({
			where: {
				patientId,
				isDeleted: false,
				appointmentDate: { gte: new Date() },
				status: { notIn: ["CANCELLED", "COMPLETED"] }
			},
			with: {
				doctor: true,
				service: true,
				clinic: true
			},
			orderBy: { appointmentDate: "asc" }
		});
	},

	// Get patient growth chart data
	async getPatientGrowthData(patientId: string, gender: "MALE" | "FEMALE") {
		const growthRecords = await db.query.growthRecord.findMany({
			where: { patientId },
			orderBy: { date: "asc" }
		});

		// Get WHO standards for comparison
		const whoStandards = await db.query.whoGrowthStandard.findMany({
			where: {
				gender
			}
		});

		return { growthRecords, whoStandards };
	}
};

// ============================================
// APPOINTMENT QUERIES
// ============================================

export const appointmentQueries = {
	async createAppointment(data: typeof schema.appointment.$inferInsert) {
		return await db.transaction(async tx => {
			const existingAppointment = await tx.query.appointment.findFirst({
				where: {
					doctorId: data.doctorId,
					time: data.time ?? "",
					isDeleted: false,
					// v2 uses operator keys like 'notIn' within the object
					status: {
						notIn: ["CANCELLED", "COMPLETED"]
					}
				}
			});

			if (existingAppointment) {
				throw new Error("Time slot already booked");
			}

			const [appointment] = await tx
				.insert(schema.appointment)
				.values({
					...data,
					id: data.id ?? crypto.randomUUID()
				})
				.returning();

			return appointment;
		});
	},

	// Cancel appointment
	async cancelAppointment(appointmentId: string, reason: string) {
		return await db.transaction(async tx => {
			const [appointment] = await tx
				.update(schema.appointment)
				.set({
					status: "CANCELLED",
					note: reason,
					updatedAt: new Date()
				})
				.where(eq(schema.appointment.id, appointmentId))
				.returning();

			// Create cancellation notification
			if (appointment) {
				await tx.insert(schema.notification).values({
					id: crypto.randomUUID(),
					userId: appointment.patientId,
					clinicId: appointment.clinicId,
					title: "Appointment Cancelled",
					body: `Your appointment has been cancelled. Reason: ${reason}`,
					type: "appointment_cancelled",
					priority: "high"
				});
			}

			return appointment;
		});
	}
};

// ============================================
// MEDICAL RECORD QUERIES
// ============================================

export const medicalRecordQueries = {
	// Create complete medical record with all related data
	async createMedicalRecord(data: {
		patientId: string;
		doctorId: string;
		clinicId: string;
		appointmentId: string;
		diagnosis: string;
		symptoms: string;
		treatmentPlan: string;
		vitalSigns?: typeof schema.vitalSign.$inferInsert;
		prescriptions?: Array<{
			medicationName: string;
			dosageValue: number;
			dosageUnit: string;
			frequency: string;
			duration: string;
		}>;
	}) {
		return await db.transaction(async tx => {
			// Create medical record
			const [medicalRecord] = await tx
				.insert(schema.medicalRecord)
				.values({
					id: crypto.randomUUID(),
					patientId: data.patientId,

					doctorId: data.doctorId,
					clinicId: data.clinicId,
					appointmentId: data.appointmentId,
					diagnosis: data.diagnosis,
					symptoms: data.symptoms,
					treatmentPlan: data.treatmentPlan,
					status: "ACTIVE"
				})
				.returning();

			// Create diagnosis record
			const [diagnosis] = await tx
				.insert(schema.diagnosis)
				.values({
					id: crypto.randomUUID(),
					patientId: data.patientId,
					doctorId: data.doctorId,
					clinicId: data.clinicId,
					appointmentId: data.appointmentId,
					medicalId: medicalRecord?.id ?? "",
					diagnosis: data.diagnosis,
					symptoms: data.symptoms,
					status: "CONFIRMED" as Status
				})
				.returning();

			// Create vital signs if provided
			if (data.vitalSigns) {
				await tx.insert(schema.vitalSign).values({
					...data.vitalSigns,
					id: crypto.randomUUID(),
					medicalId: medicalRecord?.id ?? "",
					clinicId: data.clinicId
				});
			}

			// Create prescriptions if provided
			if (data.prescriptions && data.prescriptions.length > 0) {
				const [prescription] = await tx
					.insert(schema.prescription)
					.values({
						id: crypto.randomUUID(),
						medicalRecordId: medicalRecord?.id ?? "",
						patientId: data.patientId,
						doctorId: data.doctorId,
						clinicId: data.clinicId,
						encounterId: data.appointmentId,
						status: "active",
						issuedDate: new Date()
					})
					.returning();

				for (const med of data.prescriptions) {
					// Find or create drug
					let drug = await tx.query.drug.findFirst({
						where: { name: med.medicationName }
					});

					if (!drug) {
						[drug] = await tx
							.insert(schema.drug)
							.values({
								id: crypto.randomUUID(),
								name: med.medicationName
							})
							.returning();
					}

					await tx.insert(schema.prescribedItem).values({
						id: crypto.randomUUID(),
						prescriptionId: prescription?.id ?? "",
						clinicId: data.clinicId,
						drugId: drug?.id ?? "",
						dosageValue: med.dosageValue,
						dosageUnit: med.dosageUnit,
						frequency: med.frequency as Frequency,
						duration: med.duration
					});
				}
			}

			// Update appointment status
			await tx
				.update(schema.appointment)
				.set({ status: "COMPLETED" })
				.where(eq(schema.appointment.id, data.appointmentId));

			return { medicalRecord, diagnosis };
		});
	}
};

// ============================================
// INVENTORY & PRESCRIPTION QUERIES
// ============================================

export const inventoryQueries = {
	// Check drug stock and create alert if low
	async checkDrugStock(clinicId: string, threshold = 10) {
		const lowStockDrugs = await db.query.drug.findMany({
			where: {
				quantityInStock: { lt: threshold }
			}
		});

		for (const drug of lowStockDrugs) {
			await db.insert(schema.notification).values({
				id: crypto.randomUUID(),
				userId: "admin", // Should be clinic admin
				clinicId,
				title: "Low Stock Alert",
				body: `${drug.name} is running low. Only ${drug.quantityInStock} units remaining.`,
				type: "low_stock",
				priority: "high"
			});
		}

		return lowStockDrugs;
	},

	// Dispense medication
	async dispenseMedication(data: {
		prescribedItemId: string;
		prescriptionId: string;
		quantityDispensed: number;
		dispensedBy: string;
		notes?: string;
	}) {
		return await db.transaction(async tx => {
			// Get prescribed item
			const prescribedItem = await tx.query.prescribedItem.findFirst({
				where: { id: data.prescribedItemId },
				with: { drug: true }
			});

			if (!prescribedItem) {
				throw new Error("Prescribed item not found");
			}

			// Check stock
			if (!prescribedItem.drug || (prescribedItem.drug.quantityInStock ?? 0) < data.quantityDispensed) {
				throw new Error("Insufficient stock");
			}

			// Create dispense record
			const [dispense] = await tx
				.insert(schema.medicationDispense)
				.values({
					id: crypto.randomUUID(),
					...data,
					dispensedAt: new Date()
				})
				.returning();

			// Update drug stock
			await tx
				.update(schema.drug)
				.set({
					quantityInStock: (prescribedItem.drug.quantityInStock ?? 0) - data.quantityDispensed,
					updatedAt: new Date()
				})
				.where(eq(schema.drug.id, prescribedItem.drugId));

			// Update prescribed item refills
			await tx
				.update(schema.prescribedItem)
				.set({
					refillsRemaining: (prescribedItem.refillsRemaining ?? 0) - 1,
					lastRefillDate: new Date(),
					quantityDispensedTotal: (prescribedItem.quantityDispensedTotal ?? 0) + data.quantityDispensed
				})
				.where(eq(schema.prescribedItem.id, data.prescribedItemId));

			// Create prescription log
			await tx.insert(schema.prescriptionLog).values({
				id: crypto.randomUUID(),
				prescriptionId: data.prescriptionId,
				action: "DISPENSED",
				performedBy: data.dispensedBy,
				details: `Dispensed ${data.quantityDispensed} units of ${prescribedItem.drug.name}`,
				createdAt: new Date()
			});

			return dispense;
		});
	}
};

// ============================================
// BILLING & PAYMENT QUERIES
// ============================================

export const billingQueries = {
	// Create bill for appointment
	async createBillForAppointment(appointmentId: string) {
		return await db.transaction(async tx => {
			const appointment = await tx.query.appointment.findFirst({
				where: { id: appointmentId },
				with: {
					patient: true,
					doctor: true,
					service: true
				}
			});

			if (!appointment) {
				throw new Error("Appointment not found");
			}

			// Calculate total amount
			let totalAmount = appointment.appointmentPrice ?? 0;
			if (appointment.service) {
				totalAmount += appointment.service.price || 0;
			}

			// Create payment record
			const [payment] = await tx
				.insert(schema.payment)
				.values({
					id: crypto.randomUUID(),
					clinicId: appointment.clinicId,
					patientId: appointment.patientId,
					appointmentId: appointment.id,
					billDate: new Date(),
					totalAmount,
					amount: totalAmount,
					status: "PENDING",
					receiptNumber: Math.floor(Math.random() * 1_000_000)
				})
				.returning();

			return payment;
		});
	},

	// Process payment
	async processPayment(paymentId: string, amountPaid: number, paymentMethod: string, notes?: string) {
		return await db.transaction(async tx => {
			const payment = await tx.query.payment.findFirst({
				where: { id: paymentId }
			});

			if (!payment) {
				throw new Error("Payment not found");
			}

			const [updatedPayment] = await tx
				.update(schema.payment)
				.set({
					amountPaid,
					paymentMethod: paymentMethod as PaymentMethod,
					paymentDate: new Date(),
					paidDate: new Date(),
					status: amountPaid >= (payment.totalAmount ?? 0) ? "PAID" : "PARTIAL",
					notes,
					updatedAt: new Date()
				})
				.where(eq(schema.payment.id, paymentId))
				.returning();

			return updatedPayment;
		});
	}
};

// ============================================
// NOTIFICATION QUERIES
// ============================================

export const notificationQueries = {
	// Get user notifications with pagination
	async getUserNotifications(userId: string, limit = 20, offset = 0) {
		return await db.query.notification.findMany({
			where: { userId },
			orderBy: { createdAt: "desc" },
			limit,
			offset
		});
	},

	// Mark notification as read
	async markAsRead(notificationId: string) {
		return await db
			.update(schema.notification)
			.set({ status: "read", updatedAt: new Date() })
			.where(eq(schema.notification.id, notificationId))
			.returning();
	},

	// Mark all as read
	async markAllAsRead(userId: string) {
		return await db
			.update(schema.notification)
			.set({ status: "read", updatedAt: new Date() })
			.where(and(eq(schema.notification.userId, userId), eq(schema.notification.status, "unread")))
			.returning();
	}
};

// ============================================
// SEARCH QUERIES
// ============================================

export const searchQueries = {
	// Search patients
	async searchPatients(clinicId: string, searchTerm: string) {
		return await db.query.patient.findMany({
			// In v2, where is an object. Use OR/AND keys for complex logic
			where: {
				clinicId,
				isDeleted: false,
				OR: [
					{ firstName: { ilike: `%${searchTerm}%` } },
					{ lastName: { ilike: `%${searchTerm}%` } },
					{ email: { ilike: `%${searchTerm}%` } },
					{ phone: { ilike: `%${searchTerm}%` } }
				]
			},
			with: {
				user: true
			},
			limit: 20
		});
	},

	// Search files
	async searchFiles(userId: string, searchTerm: string) {
		return await db.query.file.findMany({
			where: {
				userId,
				// Using object syntax for ilike
				searchText: { ilike: `%${searchTerm}%` }
			},
			// orderBy is now an object
			orderBy: { createdAt: "desc" }
		});
	},

	// Advanced search with filters
	async advancedSearch(filters: {
		clinicId?: string;
		patientName?: string;
		doctorName?: string;
		dateFrom?: Date;
		dateTo?: Date;
		status?: AppointmentStatus;
	}) {
		return await db.query.appointment.findMany({
			where: {
				isDeleted: false,
				// Handling isNull in v2 object syntax usually requires RAW if not natively supported
				AND: [
					{ RAW: table => sql`${table.deletedAt} IS NULL` },
					...(filters.clinicId ? [{ clinicId: filters.clinicId }] : []),
					...(filters.status ? [{ status: filters.status }] : []),
					...(filters.dateFrom && filters.dateTo
						? [
								{
									appointmentDate: {
										gte: filters.dateFrom,
										lte: filters.dateTo
									}
								}
							]
						: [])
				]
			},
			with: {
				// Corrected relation filters for v2
				patient: filters.patientName
					? {
							where: {
								OR: [
									{ firstName: { ilike: `%${filters.patientName}%` } },
									{ lastName: { ilike: `%${filters.patientName}%` } }
								]
							}
						}
					: true,
				doctor: filters.doctorName
					? {
							where: {
								name: { ilike: `%${filters.doctorName}%` }
							}
						}
					: true,
				service: true,
				bills: true
			},
			orderBy: { appointmentDate: "desc" }
		});
	}
};
// ============================================
// VACCINE & IMMUNIZATION QUERIES
// ============================================

export const vaccineQueries = {
	// Get vaccine schedule for patient based on age
	async getPatientVaccineSchedule(patientId: string) {
		const patient = await db.query.patient.findFirst({
			where: { id: patientId },
			with: {
				immunizations: true
			}
		});

		if (!patient) {
			throw new Error("Patient not found");
		}

		// Calculate age in days
		const ageInDays = Math.floor((Date.now() - patient.dateOfBirth.getTime()) / (1000 * 60 * 60 * 24));
		// Get due vaccines

		const dueVaccines = await db.query.vaccineSchedule.findMany({
			where: {
				isDeleted: false, // Simple equality
				ageInDaysMin: { lte: ageInDays }, // LTE operator as object key
				OR: [
					{ ageInDaysMax: { gte: ageInDays } } // GTE operator
				]
			}
		});
		// Filter out already administered vaccines
		const administeredVaccines = new Set(patient.immunizations.map(i => i.vaccine));

		const pendingVaccines = dueVaccines.filter(v => !administeredVaccines.has(v.vaccineName));

		return { pendingVaccines, administeredVaccines: patient.immunizations };
	},

	// Record immunization
	async recordImmunization(data: {
		patientId: string;
		clinicId: string;
		vaccine: string;
		date: Date;
		dose: string;
		lotNumber: string;
		administeredByStaffId: string;
		notes?: string;
	}) {
		return await db.transaction(async tx => {
			const [immunization] = await tx
				.insert(schema.immunization)
				.values({
					id: crypto.randomUUID(),
					recordId: crypto.randomUUID(),
					...data,
					status: "COMPLETED"
				})
				.returning();

			// Update vaccine inventory
			await tx
				.update(schema.vaccineInventory)
				.set({
					quantity: sql`${schema.vaccineInventory.quantity} - 1`,
					updatedAt: new Date()
				})
				.where(
					and(
						eq(schema.vaccineInventory.clinicId, data.clinicId),
						eq(schema.vaccineInventory.vaccineName, data.vaccine)
					)
				);

			return immunization;
		});
	}
};

export async function checkVitalSignsAccess(userId: string, patientId: string): Promise<boolean> {
	const userData = await db.query.user.findFirst({
		where: { id: userId },
		with: {
			patients: true,
			doctors: true
		}
	});

	if (!userData) {
		return false;
	}

	if (userData.role === "admin" || userData.role === "staff") {
		return true;
	}
	if (userData.role === "doctor" && userData.doctors) {
		return true;
	}
	if (userData.role === "patient" && Array.isArray(userData.patients)) {
		return userData.patients.some(p => p.id === patientId);
	}

	// Check if user is guardian
	const guardianRecord = await db.query.guardian.findFirst({
		where: {
			userId,
			patientId
		}
	});

	return !!guardianRecord;
}

// Helper function to check doctor access
export async function checkDoctorAccess(doctorId: string, userId: string, clinicId?: string) {
	const userRecord = await db.query.user.findFirst({
		where: { id: userId },
		with: {
			doctors: true,
			clinics: true
		}
	});

	if (!userRecord) {
		return false;
	}

	// Admin has full access
	if (userRecord.role === "admin" || userRecord.role === "superadmin") {
		return true;
	}

	// Staff has limited access
	if (userRecord.role === "staff") {
		return true;
	}

	// Doctor access
	if (userRecord.role === "doctor") {
		const doctorRecord = await db.query.doctor.findFirst({
			where: {
				userId,
				id: doctorId
			}
		});
		return !!doctorRecord;
	}

	// Check clinic membership
	if (clinicId) {
		const clinicMember = await db.query.clinicMember.findFirst({
			where: {
				userId,
				clinicId
			}
		});
		return !!clinicMember;
	}

	return false;
}
