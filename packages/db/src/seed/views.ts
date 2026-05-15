// =============================================================================
// SECTION 12: POSTGRESQL VIEWS (replaces SQLite views)
// =============================================================================

import { type SQL, sql } from "drizzle-orm";
import { pgView } from "drizzle-orm/pg-core";

import {
	appointment,
	clinic as clinics,
	diagnosis,
	doctor,
	growthRecord,
	guardian,
	immunization,
	labTest,
	medicalRecord,
	patient,
	payment,
	prescription,
	rating,
	service,
	staff,
	vaccineSchedule,
	vitalSign
} from "#@/schema/clinic";

// Clinic dashboard — regular view; use MATERIALIZED VIEW in production
// via raw migration for refresh control
export const clinicDashboardMV = pgView("clinic_dashboard_mv").as(qb =>
	qb
		.select({
			clinicId: clinics.id,
			clinicName: clinics.name,
			totalAppointments:
				sql<number>`(SELECT COUNT(*) FROM ${appointment} WHERE ${appointment.clinicId} = ${clinics.id})`.as(
					"total_appointments"
				),
			todayAppointments:
				sql<number>`(SELECT COUNT(*) FROM ${appointment} WHERE ${appointment.appointmentDate}::date = CURRENT_DATE AND ${appointment.clinicId} = ${clinics.id})`.as(
					"today_appointments"
				),
			upcomingAppointments:
				sql<number>`(SELECT COUNT(*) FROM ${appointment} WHERE ${appointment.appointmentDate} > NOW() AND ${appointment.status} IN ('CONFIRMED','PENDING') AND ${appointment.clinicId} = ${clinics.id})`.as(
					"upcoming_appointments"
				),
			completedAppointments:
				sql<number>`(SELECT COUNT(*) FROM ${appointment} WHERE ${appointment.status} = 'COMPLETED' AND ${appointment.clinicId} = ${clinics.id})`.as(
					"completed_appointments"
				),
			totalPatients: sql<number>`(SELECT COUNT(*) FROM ${patient} WHERE ${patient.clinicId} = ${clinics.id})`.as(
				"total_patients"
			),
			activePatients:
				sql<number>`(SELECT COUNT(*) FROM ${patient} WHERE ${patient.isActive} = true AND ${patient.clinicId} = ${clinics.id})`.as(
					"active_patients"
				),
			newPatientsThisMonth:
				sql<number>`(SELECT COUNT(*) FROM ${patient} WHERE date_trunc('month', ${patient.createdAt}) = date_trunc('month', NOW()) AND ${patient.clinicId} = ${clinics.id})`.as(
					"new_patients_this_month"
				),
			monthlyRevenue:
				sql<number>`(SELECT COALESCE(SUM(${payment.totalAmount}),0) FROM ${payment} WHERE date_trunc('month', ${payment.paymentDate}) = date_trunc('month', NOW()) AND ${payment.clinicId} = ${clinics.id})`.as(
					"monthly_revenue"
				),
			totalRevenue:
				sql<number>`(SELECT COALESCE(SUM(${payment.totalAmount}),0) FROM ${payment} WHERE ${payment.clinicId} = ${clinics.id})`.as(
					"total_revenue"
				),
			activeDoctors:
				sql<number>`(SELECT COUNT(*) FROM ${doctor} WHERE ${doctor.clinicId} = ${clinics.id} AND ${doctor.isActive} = true AND ${doctor.status} = 'ACTIVE')`.as(
					"active_doctors"
				),
			averageDoctorRating:
				sql<number>`(SELECT AVG(${doctor.rating}) FROM ${doctor} WHERE ${doctor.clinicId} = ${clinics.id})`.as(
					"average_doctor_rating"
				),
			immunizationsDue:
				sql<number>`(SELECT COUNT(*) FROM ${immunization} WHERE ${immunization.clinicId} = ${clinics.id} AND ${immunization.date}::timestamp <= NOW() + INTERVAL '7 days')`.as(
					"immunizations_due"
				),
			totalStaff: sql<number>`(SELECT COUNT(*) FROM ${staff} WHERE ${staff.clinicId} = ${clinics.id})`.as(
				"total_staff"
			),
			updatedAt: sql<Date>`NOW()`.as("updated_at")
		})
		.from(clinics)
);

export const patientOverviewMV = pgView("patient_overview_mv").as(qb =>
	qb
		.select({
			patientId: patient.id,
			fullName: sql<string>`${patient.firstName} || ' ' || ${patient.lastName}`.as("full_name"),
			dateOfBirth: patient.dateOfBirth,
			// age in months using PostgreSQL interval arithmetic
			ageMonths:
				sql<number>`EXTRACT(YEAR FROM AGE(${patient.dateOfBirth}::date)) * 12 + EXTRACT(MONTH FROM AGE(${patient.dateOfBirth}::date))`.as(
					"age_months"
				),
			gender: patient.gender,
			bloodGroup: patient.bloodGroup,
			phone: patient.phone,
			email: patient.email,
			address: patient.address,
			allergies: patient.allergies,
			medicalConditions: patient.medicalConditions,
			totalAppointments: sql<number>`COUNT(DISTINCT ${appointment.id})`.as("total_appointments"),
			lastAppointmentDate: sql<Date>`MAX(${appointment.appointmentDate})`.as("last_appointment_date"),
			upcomingAppointments:
				sql<number>`COUNT(DISTINCT CASE WHEN ${appointment.appointmentDate} > NOW() AND ${appointment.status} IN ('CONFIRMED','PENDING') THEN ${appointment.id} END)`.as(
					"upcoming_appointments"
				),
			totalEncounters: sql<number>`COUNT(DISTINCT ${diagnosis.id})`.as("total_encounters"),
			totalPrescriptions: sql<number>`COUNT(DISTINCT ${prescription.id})`.as("total_prescriptions"),
			activePrescriptions:
				sql<number>`COUNT(DISTINCT CASE WHEN ${prescription.status} = 'active' AND (${prescription.endDate} IS NULL OR ${prescription.endDate} > NOW()) THEN ${prescription.id} END)`.as(
					"active_prescriptions"
				),
			totalImmunizations: sql<number>`COUNT(DISTINCT ${immunization.id})`.as("total_immunizations"),
			lastWeight:
				sql<number>`(SELECT ${growthRecord.weight} FROM ${growthRecord} WHERE ${growthRecord.patientId} = ${patient.id} ORDER BY ${growthRecord.recordedAt} DESC LIMIT 1)`.as(
					"last_weight"
				),
			lastHeight:
				sql<number>`(SELECT ${growthRecord.height} FROM ${growthRecord} WHERE ${growthRecord.patientId} = ${patient.id} ORDER BY ${growthRecord.recordedAt} DESC LIMIT 1)`.as(
					"last_height"
				),
			guardianPhone:
				sql<string>`(SELECT ${guardian.phone} FROM ${guardian} WHERE ${guardian.patientId} = ${patient.id} AND ${guardian.isPrimary} = true LIMIT 1)`.as(
					"guardian_phone"
				),
			clinicId: patient.clinicId,
			updatedAt: sql<Date>`NOW()`.as("updated_at")
		})
		.from(patient)
		.leftJoin(appointment, sql`${appointment.patientId} = ${patient.id}`)
		.leftJoin(diagnosis, sql`${diagnosis.patientId} = ${patient.id}`)
		.leftJoin(prescription, sql`${prescription.patientId} = ${patient.id}`)
		.leftJoin(immunization, sql`${immunization.patientId} = ${patient.id}`)
		.leftJoin(vitalSign, sql`${vitalSign.patientId} = ${patient.id}`)
		.leftJoin(guardian, sql`${guardian.patientId} = ${patient.id}`)
		.groupBy(
			patient.id,
			patient.firstName,
			patient.lastName,
			patient.dateOfBirth,
			patient.gender,
			patient.bloodGroup,
			patient.phone,
			patient.email,
			patient.address,
			patient.allergies,
			patient.medicalConditions,
			patient.clinicId
		)
);

export const doctorPerformanceMV = pgView("doctor_performance_mv").as(qb =>
	qb
		.select({
			doctorId: doctor.id,
			name: doctor.name,
			specialty: doctor.specialty,
			email: doctor.email,
			phone: doctor.phone,
			rating: doctor.rating,
			totalAppointments: sql<number>`COUNT(DISTINCT ${appointment.id})`.as("total_appointments"),
			appointmentsThisMonth:
				sql<number>`COUNT(DISTINCT CASE WHEN date_trunc('month', ${appointment.appointmentDate}) = date_trunc('month', NOW()) THEN ${appointment.id} END)`.as(
					"appointments_this_month"
				),
			completedAppointments:
				sql<number>`COUNT(DISTINCT CASE WHEN ${appointment.status} = 'COMPLETED' THEN ${appointment.id} END)`.as(
					"completed_appointments"
				),
			cancellationRate:
				sql<number>`(COUNT(DISTINCT CASE WHEN ${appointment.status} = 'CANCELLED' THEN ${appointment.id} END) * 100.0 / NULLIF(COUNT(DISTINCT ${appointment.id}), 0))`.as(
					"cancellation_rate"
				),
			totalPatients: sql<number>`COUNT(DISTINCT ${patient.id})`.as("total_patients"),
			totalRevenue: sql<number>`COALESCE(SUM(${payment.totalAmount}), 0)`.as("total_revenue"),
			monthlyRevenue:
				sql<number>`COALESCE(SUM(CASE WHEN date_trunc('month', ${payment.paymentDate}) = date_trunc('month', NOW()) THEN ${payment.totalAmount} ELSE 0 END), 0)`.as(
					"monthly_revenue"
				),
			totalPrescriptions: sql<number>`COUNT(DISTINCT ${prescription.id})`.as("total_prescriptions"),
			averagePatientRating: sql<number>`COALESCE(AVG(${rating.rating}), 0)`.as("average_patient_rating"),
			clinicId: doctor.clinicId,
			updatedAt: sql<Date>`NOW()`.as("updated_at")
		})
		.from(doctor)
		.leftJoin(appointment, sql`${appointment.doctorId} = ${doctor.id}`)
		.leftJoin(patient, sql`${patient.id} = ${appointment.patientId}`)
		.leftJoin(payment, sql`${payment.appointmentId} = ${appointment.id}`)
		.leftJoin(prescription, sql`${prescription.doctorId} = ${doctor.id}`)
		.leftJoin(rating, sql`${rating.staffId} = ${doctor.id}`)
		.groupBy(doctor.id, doctor.name, doctor.specialty, doctor.email, doctor.phone, doctor.rating, doctor.clinicId)
);

export const appointmentScheduleMV = pgView("appointment_schedule_mv").as(qb =>
	qb
		.select({
			appointmentId: sql<string>`${appointment.id}`.as("appointment_id"),
			date: appointment.appointmentDate,
			startTime: appointment.time,
			status: appointment.status,
			type: appointment.type,
			reason: appointment.reason,
			durationMinutes: appointment.durationMinutes,
			patientId: sql<string>`${patient.id}`.as("patient_id"),
			patientName: sql<string>`${patient.firstName} || ' ' || ${patient.lastName}`.as("patient_name"),
			patientAgeMonths:
				sql<number>`EXTRACT(YEAR FROM AGE(${patient.dateOfBirth}::date)) * 12 + EXTRACT(MONTH FROM AGE(${patient.dateOfBirth}::date))`.as(
					"patient_age_months"
				),
			patientGender: patient.gender,
			patientPhone: patient.phone,
			doctorId: sql<string>`${doctor.id}`.as("doctor_id"),
			doctorName: doctor.name,
			doctorSpecialty: doctor.specialty,
			doctorColorCode: doctor.colorCode,
			serviceId: sql<string>`${service.id}`.as("service_id"),
			serviceName: service.serviceName,
			serviceCategory: service.category,
			servicePrice: service.price,
			paymentStatus: sql<string>`${payment.status}`.as("payment_status"),
			totalAmount: payment.totalAmount,
			amountPaid: payment.amountPaid,
			clinicId: appointment.clinicId,
			// tsvector search column — use GIN index in production
			searchVector:
				sql<string>`to_tsvector('english', ${patient.firstName} || ' ' || ${patient.lastName} || ' ' || ${doctor.name} || ' ' || COALESCE(${appointment.reason}, '') || ' ' || COALESCE(${service.serviceName}, ''))`.as(
					"search_vector"
				),
			updatedAt: sql<Date>`NOW()`.as("updated_at")
		})
		.from(appointment)
		.innerJoin(patient, sql`${patient.id} = ${appointment.patientId}`)
		.innerJoin(doctor, sql`${doctor.id} = ${appointment.doctorId}`)
		.leftJoin(service, sql`${service.id} = ${appointment.serviceId}`)
		.leftJoin(payment, sql`${payment.appointmentId} = ${appointment.id}`)
);

export const patientGrowthChartMV = pgView("patient_growth_chart_mv").as(qb =>
	qb
		.select({
			patientId: patient.id,
			fullName: sql<string>`${patient.firstName} || ' ' || ${patient.lastName}`.as("full_name"),
			gender: patient.gender,
			dateOfBirth: patient.dateOfBirth,
			ageDays: growthRecord.ageDays,
			ageMonths: growthRecord.ageMonths,
			recordedAt: growthRecord.recordedAt,
			weight: growthRecord.weight,
			height: growthRecord.height,
			headCircumference: growthRecord.headCircumference,
			bmi: growthRecord.bmi,
			weightForAgeZ: growthRecord.weightForAgeZ,
			heightForAgeZ: growthRecord.heightForAgeZ,
			hcForAgeZ: growthRecord.hcForAgeZ,
			weightPercentile: sql<string>`CASE
        WHEN ${growthRecord.weightForAgeZ} < -3 THEN 'Severely Underweight'
        WHEN ${growthRecord.weightForAgeZ} < -2 THEN 'Underweight'
        WHEN ${growthRecord.weightForAgeZ} <= 1  THEN 'Normal'
        WHEN ${growthRecord.weightForAgeZ} <= 2  THEN 'Overweight'
        ELSE 'Obese'
      END`.as("weight_percentile"),
			heightPercentile: sql<string>`CASE
        WHEN ${growthRecord.heightForAgeZ} < -3 THEN 'Severely Stunted'
        WHEN ${growthRecord.heightForAgeZ} < -2 THEN 'Stunted'
        WHEN ${growthRecord.heightForAgeZ} <= 1  THEN 'Normal'
        WHEN ${growthRecord.heightForAgeZ} <= 2  THEN 'Tall'
        ELSE 'Very Tall'
      END`.as("height_percentile"),
			notes: growthRecord.notes,
			clinicId: patient.clinicId
		})
		.from(patient)
		.innerJoin(growthRecord, sql`${growthRecord.patientId} = ${patient.id}`)
);

export const immunizationScheduleMV = pgView("immunization_schedule_mv").as(qb =>
	qb
		.select({
			patientId: patient.id,
			fullName: sql<string>`${patient.firstName} || ' ' || ${patient.lastName}`.as("full_name"),
			dateOfBirth: patient.dateOfBirth,
			ageMonths:
				sql<number>`EXTRACT(YEAR FROM AGE(${patient.dateOfBirth}::date)) * 12 + EXTRACT(MONTH FROM AGE(${patient.dateOfBirth}::date))`.as(
					"age_months"
				),
			immunizationId: sql<string>`${immunization.id}`.as("immunization_id"),
			// name: immunization.vaccine.name,
			doseNumber: immunization.dose,
			administrationDate: immunization.date,
			isMandatory: vaccineSchedule.isMandatory,
			description: vaccineSchedule.description,
			notes: immunization.notes,
			clinicId: patient.clinicId
		})
		.from(patient)
		.innerJoin(immunization, sql`${immunization.patientId} = ${patient.id}`)
		.leftJoin(
			vaccineSchedule,
			sql`${vaccineSchedule.vaccineName} = ${immunization.vaccine.name}
        AND ${vaccineSchedule.ageInDaysMin} <= EXTRACT(EPOCH FROM (NOW() - ${patient.dateOfBirth}::timestamp)) / 86400`
		)
);

export const medicalRecordsMV = pgView("medical_records_mv").as(qb =>
	qb
		.select({
			medicalRecordId: sql<string>`${medicalRecord.id}`.as("medical_record_id"),
			patientId: sql<string>`${patient.id}`.as("patient_id"),
			patientName: sql<string>`${patient.firstName} || ' ' || ${patient.lastName}`.as("patient_name"),
			doctorId: sql<string>`${doctor.id}`.as("doctor_id"),
			doctorName: doctor.name,
			doctorSpecialty: doctor.specialty,
			encounterId: sql<string>`${diagnosis.id}`.as("encounter_id"),
			encounterDate: diagnosis.date,
			encounterType: diagnosis.type,
			diagnosisText: diagnosis.diagnosis,
			treatment: diagnosis.treatment,
			appointmentId: sql<string>`${appointment.id}`.as("appointment_id"),
			appointmentDate: appointment.appointmentDate,
			appointmentReason: appointment.reason,
			symptoms: medicalRecord.symptoms,
			followUpDate: medicalRecord.followUpDate,
			prescriptionCount:
				sql<number>`(SELECT COUNT(*) FROM ${prescription} WHERE ${prescription.encounterId} = ${diagnosis.id})`.as(
					"prescription_count"
				),
			labTestCount:
				sql<number>`(SELECT COUNT(*) FROM ${labTest} WHERE ${labTest.recordId} = ${medicalRecord.id})`.as(
					"lab_test_count"
				),
			clinicId: medicalRecord.clinicId,
			searchVector:
				sql<string>`to_tsvector('english', ${patient.firstName} || ' ' || ${patient.lastName} || ' ' || ${doctor.name} || ' ' || COALESCE(${medicalRecord.diagnosis}, '') || ' ' || COALESCE(${medicalRecord.symptoms}, ''))`.as(
					"search_vector"
				)
		})
		.from(medicalRecord)
		.innerJoin(patient, sql`${patient.id} = ${medicalRecord.patientId}`)
		.innerJoin(doctor, sql`${doctor.id} = ${medicalRecord.doctorId}`)
		.leftJoin(diagnosis, sql`${diagnosis.medicalId} = ${medicalRecord.id}`)
		.leftJoin(appointment, sql`${appointment.id} = ${medicalRecord.appointmentId}`)
);

// =============================================================================
// SECTION 13: MATERIALIZED VIEW REFRESH HELPERS
// (In production: schedule via pg_cron or application-level job)
// =============================================================================

export async function refreshAllMaterializedViews() {
	// These are regular views above; if converted to MATERIALIZED VIEWs via raw migration:
	// await db.execute(sql`REFRESH MATERIALIZED VIEW CONCURRENTLY clinic_dashboard_mv`);
	// await db.execute(sql`REFRESH MATERIALIZED VIEW CONCURRENTLY patient_overview_mv`);
	// await db.execute(sql`REFRESH MATERIALIZED VIEW CONCURRENTLY doctor_performance_mv`);
}

export async function refreshClinicViews(_clinicId: string) {
	// Targeted refresh for a specific clinic's views
}

export async function refreshPatientViews(_patientId: string) {
	// Targeted refresh for a specific patient's views
}

// =============================================================================
// SECTION 14: SORT COLUMN HELPERS (preserved from original)
// =============================================================================

const appointmentSortMap: Record<string, SQL<unknown>> = {
	date: sql`${appointmentScheduleMV.date}`,
	patientName: sql`${appointmentScheduleMV.patientName}`,
	doctorName: sql`${appointmentScheduleMV.doctorName}`,
	status: sql`${appointmentScheduleMV.status}`,
	time: sql`${appointmentScheduleMV.startTime}`
};

const patientSortMap: Record<string, SQL<unknown>> = {
	name: sql`${patientOverviewMV.fullName}`,
	age: sql`${patientOverviewMV.ageMonths}`,
	lastVisit: sql`${patientOverviewMV.lastAppointmentDate}`
};

const doctorSortMap: Record<string, SQL<unknown>> = {
	name: sql`${doctorPerformanceMV.name}`,
	specialty: sql`${doctorPerformanceMV.specialty}`,
	rating: sql`${doctorPerformanceMV.rating}`,
	appointments: sql`${doctorPerformanceMV.totalAppointments}`,
	revenue: sql`${doctorPerformanceMV.totalRevenue}`
};

export function getAppointmentSortColumn(sortBy: string): SQL<unknown> {
	return appointmentSortMap[sortBy] ?? sql`${appointmentScheduleMV.date}`;
}

export function getPatientSortColumn(sortBy: string): SQL<unknown> {
	return patientSortMap[sortBy] ?? sql`${patientOverviewMV.fullName}`;
}

export function getDoctorSortColumn(sortBy: string): SQL<unknown> {
	return doctorSortMap[sortBy] ?? sql`${doctorPerformanceMV.name}`;
}
