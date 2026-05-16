import type { RouterClient } from "@orpc/server";

import { protectedProcedure, publicProcedure } from "../index";
import { getAdmiDashboardStats, userAuthProcedures } from "./admin";
import {
	cancelAppointment,
	createAppointment,
	getAppointmentById,
	getAppointments,
	getAppointmentsInRange,
	listAppointments,
	updateAppointmentStatus
} from "./appointment";
import { authRouter } from "./auth";
import { addClinicMember, createClinic, getClinicStats } from "./clinic";
import {
	getDashboardStats,
	getDoctorPerformance,
	getPatientDemographics,
	getRecentAppointments,
	getRevenueOverview
} from "./dashboard";
import {
	addWorkingDay,
	bulkUpdateDoctorStatus,
	createDoctor,
	deleteDoctor,
	getAvailableDoctors,
	getDoctor,
	getDoctorSchedule,
	getDoctorStatistics,
	getDoctorsBySpecialty,
	getSpecialties,
	listDoctors,
	permanentlyDeleteDoctor,
	removeWorkingDay,
	updateDoctor
} from "./doctor";
import {
	addPrescription,
	addVitalSigns,
	completeEncounter,
	createEncounter,
	deleteEncounter,
	getEncounter,
	getEncounterStats,
	getEncountersByDateRange,
	listEncounters,
	updateEncounter
} from "./encounter";
import { getGrowthChart, getGrowthPercentile, recordGrowth } from "./growth";
import { healthRouter } from "./health";
import { getPatientImmunizationSchedule, recordImmunization } from "./immunization";
import {
	createCompleteEncounter,
	createDiagnosis,
	createMedicalRecord,
	getLatestVitalSigns,
	getMedicalRecordById,
	getPatientMedicalHistory,
	updateDiagnosis
} from "./medical-record";
import {
	clearAll,
	createNotification,
	deleteNotification,
	getUserNotifications,
	listNotifications,
	markAllAsRead,
	markAsRead
} from "./notifications";
import {
	createPatient,
	deletePatient,
	getPatient,
	getPatientStats,
	getPatientWithDetails,
	listPatients,
	updatePatient
} from "./patient";
import {
	createPrescription,
	getPatientActivePrescriptions,
	getPrescription,
	listDrugs,
	updatePrescription
} from "./prescription";
import { privateRouter } from "./private";
import { getService, listServices } from "./service";
import { todoRouter } from "./todo";
import {
	createVitalSigns,
	deleteDiagnosis,
	deleteVitalSigns,
	getDiagnosisById,
	getDiagnosisStatistics,
	getPatientHistory,
	getVitalSignsById,
	getVitalSignsTrend,
	listDiagnoses,
	listVitalSignsByPatient,
	updateVitalSigns
} from "./vital-sign";

export const appRouter = {
	healthCheck: publicProcedure.handler(() => "OK"),
	privateData: protectedProcedure.handler(({ context }) => ({
		message: "This is private",
		user: context?.user
	})),
	health: healthRouter,
	private: privateRouter,
	todo: todoRouter,
	appointments: {
		create: createAppointment,
		get: getAppointments,
		getById: getAppointmentById,
		list: listAppointments,
		cancel: cancelAppointment,
		getByDateRange: getAppointmentsInRange,
		update: updateAppointmentStatus
	},

	// ── Dashboard ─────────────────────────────────────────────────────────────
	dashboard: {
		getDashboardStats,
		getDoctorPerformance,
		getPatientDemographics,
		getRecentAppointments,
		getRevenueOverview
	},

	// ── Clinic management (admin) ─────────────────────────────────────────────
	clinic: {
		create: createClinic,
		addMember: addClinicMember,
		getStats: getClinicStats
	},

	// ── Doctors ───────────────────────────────────────────────────────────────
	doctors: {
		list: listDoctors,
		get: getDoctor,
		getStats: getDoctorStatistics,
		create: createDoctor,
		getWithSchedule: getDoctorSchedule,
		getAvailable: getAvailableDoctors
	},

	// ── Growth tracking ───────────────────────────────────────────────────────
	growth: {
		record: recordGrowth,
		getChart: getGrowthChart,
		getPercentile: getGrowthPercentile
	},

	// ── Vital signs & diagnoses ───────────────────────────────────────────────
	vitalSigns: {
		create: createVitalSigns,
		update: updateVitalSigns,
		delete: deleteVitalSigns,
		getById: getVitalSignsById,
		getLatest: getLatestVitalSigns,
		getTrend: getVitalSignsTrend,
		list: listVitalSignsByPatient,
		getHistory: getPatientHistory
	},
	diagnoses: {
		create: createDiagnosis,
		update: updateDiagnosis,
		delete: deleteDiagnosis,
		getById: getDiagnosisById,
		list: listDiagnoses,
		getStatistics: getDiagnosisStatistics
	},

	// ── Immunizations ─────────────────────────────────────────────────────────
	immunizations: {
		record: recordImmunization,
		getSchedule: getPatientImmunizationSchedule
	},

	// ── Medical records ───────────────────────────────────────────────────────
	medicalRecords: {
		createCompleteEncounter,
		get: getMedicalRecordById,
		create: createMedicalRecord,
		getHistory: getPatientMedicalHistory
	},

	// ── Patients ──────────────────────────────────────────────────────────────
	patients: {
		create: createPatient,
		get: getPatient,
		list: listPatients,
		update: updatePatient,
		delete: deletePatient,
		getDetails: getPatientWithDetails,
		getStats: getPatientStats
	},

	// ── Prescriptions ─────────────────────────────────────────────────────────
	prescriptions: {
		create: createPrescription,
		get: getPrescription,
		listDrugs,
		update: updatePrescription,
		getActiveForPatient: getPatientActivePrescriptions
	},

	// ── Encounters ────────────────────────────────────────────────────────────
	encounters: {
		create: createEncounter,
		list: listEncounters
	},

	// ── Services ──────────────────────────────────────────────────────────────
	services: {
		list: listServices,
		get: getService
	},
	admin: {
		getStats: getAdmiDashboardStats,
		getCurrentUser: userAuthProcedures.getCurrentUser,
		updateUser: userAuthProcedures.updateUser,
		listUsers: userAuthProcedures.listUsers,
		updateUserRole: userAuthProcedures.updateUserRole,
		createUser: userAuthProcedures.createUser,
		banUser: userAuthProcedures.banUser,
		unbanUser: userAuthProcedures.unbanUser,
		removeUser: userAuthProcedures.removeUser,
		revokeAllUserSessions: userAuthProcedures.revokeAllUserSessions
	},
	appointment: {
		create: createAppointment,
		get: getAppointments,
		getByDate: getAppointmentsInRange,
		updateStatus: updateAppointmentStatus,
		list: listAppointments,
		getByid: getAppointmentById,
		cancel: cancelAppointment
	},
	auth: authRouter,

	doctor: {
		createDoctor,
		getDoctor,
		updateDoctor,
		deleteDoctor,
		permanentlyDeleteDoctor,
		getAvailableDoctors,
		getDoctorSchedule,
		addWorkingDay,
		removeWorkingDay,
		listDoctors,
		getDoctorsBySpecialty,
		getDoctorStatistics,
		bulkUpdateDoctorStatus,
		getSpecialties
	},
	encounter: {
		createEncounter,
		updateEncounter,
		completeEncounter,
		addPrescription,
		addVitalSigns,
		getEncounter,
		listEncounters,
		deleteEncounter,
		getEncountersByDateRange,
		getEncounterStats
	},
	notifications: {
		create: createNotification,
		list: listNotifications,
		markAsRead,
		markAllAsRead,
		get: getUserNotifications,
		delete: deleteNotification,
		clearAll
	}
};
export type AppRouter = typeof appRouter;
export type AppRouterClient = RouterClient<typeof appRouter>;
