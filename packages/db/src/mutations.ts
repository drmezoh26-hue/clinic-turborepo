// lib/api/mutations.ts
/**
 * Auto-generated mutations with Drizzle model inference
 */

import { eq, type InferInsertModel, type InferSelectModel, inArray } from "drizzle-orm";

import { db } from "#@/index";
import { schema } from "#@/schema/index";
// ============ User Mutations ============

export type User = InferSelectModel<typeof schema.user>;
export type CreateUserInput = InferInsertModel<typeof schema.user>;
export type UpdateUserInput = Partial<CreateUserInput>;

export async function createUser(data: CreateUserInput) {
	const [result] = await db.insert(schema.user).values(data).returning();
	return result;
}

export async function createManyUsers(data: CreateUserInput[]) {
	return await db.insert(schema.user).values(data).returning();
}

export async function updateUser(id: string, data: UpdateUserInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.user).set(updateData).where(eq(schema.user.id, id)).returning();
	return result;
}

export async function updateManyUsers(ids: string[], data: UpdateUserInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.user).set(updateData).where(inArray(schema.user.id, ids)).returning();
}

export async function deleteUser(id: string) {
	const [result] = await db.delete(schema.user).where(eq(schema.user.id, id)).returning();
	return result;
}

// ============ Session Mutations ============

export type Session = InferSelectModel<typeof schema.session>;
export type CreateSessionInput = InferInsertModel<typeof schema.session>;
export type UpdateSessionInput = Partial<CreateSessionInput>;

export async function createSession(data: CreateSessionInput) {
	const [result] = await db.insert(schema.session).values(data).returning();
	return result;
}

export async function createManySessions(data: CreateSessionInput[]) {
	return await db.insert(schema.session).values(data).returning();
}

export async function updateSession(id: string, data: UpdateSessionInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.session).set(updateData).where(eq(schema.session.id, id)).returning();
	return result;
}

export async function updateManySessions(ids: string[], data: UpdateSessionInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.session).set(updateData).where(inArray(schema.session.id, ids)).returning();
}

export async function deleteSession(id: string) {
	const [result] = await db.delete(schema.session).where(eq(schema.session.id, id)).returning();
	return result;
}

// ============ Account Mutations ============

export type Account = InferSelectModel<typeof schema.account>;
export type CreateAccountInput = InferInsertModel<typeof schema.account>;
export type UpdateAccountInput = Partial<CreateAccountInput>;

export async function createAccount(data: CreateAccountInput) {
	const [result] = await db.insert(schema.account).values(data).returning();
	return result;
}

export async function createManyAccounts(data: CreateAccountInput[]) {
	return await db.insert(schema.account).values(data).returning();
}

export async function updateAccount(id: string, data: UpdateAccountInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.account).set(updateData).where(eq(schema.account.id, id)).returning();
	return result;
}

export async function updateManyAccounts(ids: string[], data: UpdateAccountInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.account).set(updateData).where(inArray(schema.account.id, ids)).returning();
}

export async function deleteAccount(id: string) {
	const [result] = await db.delete(schema.account).where(eq(schema.account.id, id)).returning();
	return result;
}

// ============ Verification Mutations ============

export type Verification = InferSelectModel<typeof schema.verification>;
export type CreateVerificationInput = InferInsertModel<typeof schema.verification>;
export type UpdateVerificationInput = Partial<CreateVerificationInput>;

export async function createVerification(data: CreateVerificationInput) {
	const [result] = await db.insert(schema.verification).values(data).returning();
	return result;
}

export async function createManyVerifications(data: CreateVerificationInput[]) {
	return await db.insert(schema.verification).values(data).returning();
}

export async function updateVerification(id: string, data: UpdateVerificationInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.verification)
		.set(updateData)
		.where(eq(schema.verification.id, id))
		.returning();
	return result;
}

export async function updateManyVerifications(ids: string[], data: UpdateVerificationInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.verification).set(updateData).where(inArray(schema.verification.id, ids)).returning();
}

export async function deleteVerification(id: string) {
	const [result] = await db.delete(schema.verification).where(eq(schema.verification.id, id)).returning();
	return result;
}

// ============ TwoFactor Mutations ============

export type TwoFactor = InferSelectModel<typeof schema.twoFactor>;
export type CreateTwoFactorInput = InferInsertModel<typeof schema.twoFactor>;
export type UpdateTwoFactorInput = Partial<CreateTwoFactorInput>;

export async function createTwoFactor(data: CreateTwoFactorInput) {
	const [result] = await db.insert(schema.twoFactor).values(data).returning();
	return result;
}

export async function createManyTwoFactors(data: CreateTwoFactorInput[]) {
	return await db.insert(schema.twoFactor).values(data).returning();
}

export async function updateTwoFactor(id: string, data: UpdateTwoFactorInput) {
	const updateData = { ...data };

	const [result] = await db.update(schema.twoFactor).set(updateData).where(eq(schema.twoFactor.id, id)).returning();
	return result;
}

export async function updateManyTwoFactors(ids: string[], data: UpdateTwoFactorInput) {
	const updateData = { ...data };

	return await db.update(schema.twoFactor).set(updateData).where(inArray(schema.twoFactor.id, ids)).returning();
}

export async function deleteTwoFactor(id: string) {
	const [result] = await db.delete(schema.twoFactor).where(eq(schema.twoFactor.id, id)).returning();
	return result;
}

// ============ UserQuota Mutations ============

export type UserQuota = InferSelectModel<typeof schema.userQuota>;
export type CreateUserQuotaInput = InferInsertModel<typeof schema.userQuota>;
export type UpdateUserQuotaInput = Partial<CreateUserQuotaInput>;

export async function createUserQuota(data: CreateUserQuotaInput) {
	const [result] = await db.insert(schema.userQuota).values(data).returning();
	return result;
}

export async function createManyUserQuotas(data: CreateUserQuotaInput[]) {
	return await db.insert(schema.userQuota).values(data).returning();
}

export async function updateUserQuota(id: string, data: UpdateUserQuotaInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.userQuota)
		.set(updateData)
		.where(eq(schema.userQuota.userId, id))
		.returning();
	return result;
}

export async function updateManyUserQuotas(ids: string[], data: UpdateUserQuotaInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.userQuota).set(updateData).where(inArray(schema.userQuota.userId, ids)).returning();
}

export async function deleteUserQuota(id: string) {
	const [result] = await db.delete(schema.userQuota).where(eq(schema.userQuota.userId, id)).returning();
	return result;
}

// ============ Folders Mutations ============

export type Folders = InferSelectModel<typeof schema.folder>;
export type CreateFoldersInput = InferInsertModel<typeof schema.folder>;
export type UpdateFoldersInput = Partial<CreateFoldersInput>;

export async function createFolders(data: CreateFoldersInput) {
	const [result] = await db.insert(schema.folder).values(data).returning();
	return result;
}

export async function createManyFolderss(data: CreateFoldersInput[]) {
	return await db.insert(schema.folder).values(data).returning();
}

export async function updateFolders(id: string, data: UpdateFoldersInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.folder).set(updateData).where(eq(schema.folder.id, id)).returning();
	return result;
}

export async function updateManyFolderss(ids: string[], data: UpdateFoldersInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.folder).set(updateData).where(inArray(schema.folder.id, ids)).returning();
}

export async function deleteFolders(id: string) {
	const [result] = await db.delete(schema.folder).where(eq(schema.folder.id, id)).returning();
	return result;
}

// ============ Files Mutations ============

export type Files = InferSelectModel<typeof schema.file>;
export type CreateFilesInput = InferInsertModel<typeof schema.file>;
export type UpdateFilesInput = Partial<CreateFilesInput>;

export async function createFiles(data: CreateFilesInput) {
	const [result] = await db.insert(schema.file).values(data).returning();
	return result;
}

export async function createManyFiless(data: CreateFilesInput[]) {
	return await db.insert(schema.file).values(data).returning();
}

export async function updateFiles(id: string, data: UpdateFilesInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.file).set(updateData).where(eq(schema.file.id, id)).returning();
	return result;
}

export async function updateManyFiless(ids: string[], data: UpdateFilesInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.file).set(updateData).where(inArray(schema.file.id, ids)).returning();
}

export async function deleteFiles(id: string) {
	const [result] = await db.delete(schema.file).where(eq(schema.file.id, id)).returning();
	return result;
}

// ============ ConfigStore Mutations ============

export type ConfigStore = InferSelectModel<typeof schema.configStore>;
export type CreateConfigStoreInput = InferInsertModel<typeof schema.configStore>;
export type UpdateConfigStoreInput = Partial<CreateConfigStoreInput>;

export async function createConfigStore(data: CreateConfigStoreInput) {
	const [result] = await db.insert(schema.configStore).values(data).returning();
	return result;
}

export async function createManyConfigStores(data: CreateConfigStoreInput[]) {
	return await db.insert(schema.configStore).values(data).returning();
}

export async function updateConfigStore(id: string, data: UpdateConfigStoreInput) {
	const updateData = { ...data };

	const [result] = await db
		.update(schema.configStore)
		.set(updateData)
		.where(eq(schema.configStore.key, id))
		.returning();
	return result;
}

export async function updateManyConfigStores(ids: string[], data: UpdateConfigStoreInput) {
	const updateData = { ...data };

	return await db.update(schema.configStore).set(updateData).where(inArray(schema.configStore.key, ids)).returning();
}

export async function deleteConfigStore(id: string) {
	const [result] = await db.delete(schema.configStore).where(eq(schema.configStore.key, id)).returning();
	return result;
}

// ============ Invites Mutations ============

export type Invites = InferSelectModel<typeof schema.invite>;
export type CreateInvitesInput = InferInsertModel<typeof schema.invite>;
export type UpdateInvitesInput = Partial<CreateInvitesInput>;

export async function createInvites(data: CreateInvitesInput) {
	const [result] = await db.insert(schema.invite).values(data).returning();
	return result;
}

export async function createManyInvitess(data: CreateInvitesInput[]) {
	return await db.insert(schema.invite).values(data).returning();
}

export async function updateInvites(id: string, data: UpdateInvitesInput) {
	const updateData = { ...data };

	const [result] = await db.update(schema.invite).set(updateData).where(eq(schema.invite.code, id)).returning();
	return result;
}

export async function updateManyInvitess(ids: string[], data: UpdateInvitesInput) {
	const updateData = { ...data };

	return await db.update(schema.invite).set(updateData).where(inArray(schema.invite.code, ids)).returning();
}

export async function deleteInvites(id: string) {
	const [result] = await db.delete(schema.invite).where(eq(schema.invite.code, id)).returning();
	return result;
}

// ============ Clinics Mutations ============

export type Clinics = InferSelectModel<typeof schema.clinic>;
export type CreateClinicsInput = InferInsertModel<typeof schema.clinic>;
export type UpdateClinicsInput = Partial<CreateClinicsInput>;

export async function createClinics(data: CreateClinicsInput) {
	const [result] = await db.insert(schema.clinic).values(data).returning();
	return result;
}

export async function createManyClinicss(data: CreateClinicsInput[]) {
	return await db.insert(schema.clinic).values(data).returning();
}

export async function updateClinics(id: string, data: UpdateClinicsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.clinic).set(updateData).where(eq(schema.clinic.id, id)).returning();
	return result;
}

export async function updateManyClinicss(ids: string[], data: UpdateClinicsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.clinic).set(updateData).where(inArray(schema.clinic.id, ids)).returning();
}

export async function deleteClinics(id: string) {
	const [result] = await db.delete(schema.clinic).where(eq(schema.clinic.id, id)).returning();
	return result;
}

export async function softDeleteClinics(id: string) {
	const [result] = await db
		.update(schema.clinic)
		.set({ deletedAt: new Date() })
		.where(eq(schema.clinic.id, id))
		.returning();
	return result;
}

export async function restoreClinics(id: string) {
	const [result] = await db
		.update(schema.clinic)
		.set({ deletedAt: null })
		.where(eq(schema.clinic.id, id))
		.returning();
	return result;
}

// ============ ClinicMembers Mutations ============

export type ClinicMembers = InferSelectModel<typeof schema.clinicMember>;
export type CreateClinicMembersInput = InferInsertModel<typeof schema.clinicMember>;
export type UpdateClinicMembersInput = Partial<CreateClinicMembersInput>;

export async function createClinicMembers(data: CreateClinicMembersInput) {
	const [result] = await db.insert(schema.clinicMember).values(data).returning();
	return result;
}

export async function createManyClinicMemberss(data: CreateClinicMembersInput[]) {
	return await db.insert(schema.clinicMember).values(data).returning();
}

export async function updateClinicMembers(id: string, data: UpdateClinicMembersInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.clinicMember)
		.set(updateData)
		.where(eq(schema.clinicMember.userId, id))
		.returning();
	return result;
}

export async function updateManyClinicMemberss(ids: string[], data: UpdateClinicMembersInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.clinicMember)
		.set(updateData)
		.where(inArray(schema.clinicMember.userId, ids))
		.returning();
}

export async function deleteClinicMembers(id: string) {
	const [result] = await db.delete(schema.clinicMember).where(eq(schema.clinicMember.userId, id)).returning();
	return result;
}

// ============ Doctor Mutations ============

export type Doctor = InferSelectModel<typeof schema.doctor>;
export type CreateDoctorInput = InferInsertModel<typeof schema.doctor>;
export type UpdateDoctorInput = Partial<CreateDoctorInput>;

export async function createDoctor(data: CreateDoctorInput) {
	const [result] = await db.insert(schema.doctor).values(data).returning();
	return result;
}

export async function createManyDoctors(data: CreateDoctorInput[]) {
	return await db.insert(schema.doctor).values(data).returning();
}

export async function updateDoctor(id: string, data: UpdateDoctorInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.doctor).set(updateData).where(eq(schema.doctor.id, id)).returning();
	return result;
}

export async function updateManyDoctors(ids: string[], data: UpdateDoctorInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.doctor).set(updateData).where(inArray(schema.doctor.id, ids)).returning();
}

export async function deleteDoctor(id: string) {
	const [result] = await db.delete(schema.doctor).where(eq(schema.doctor.id, id)).returning();
	return result;
}

export async function softDeleteDoctor(id: string) {
	const [result] = await db
		.update(schema.doctor)
		.set({ deletedAt: new Date() })
		.where(eq(schema.doctor.id, id))
		.returning();
	return result;
}

export async function restoreDoctor(id: string) {
	const [result] = await db
		.update(schema.doctor)
		.set({ deletedAt: null })
		.where(eq(schema.doctor.id, id))
		.returning();
	return result;
}

// ============ WorkingDay Mutations ============

export type WorkingDay = InferSelectModel<typeof schema.workingDay>;
export type CreateWorkingDayInput = InferInsertModel<typeof schema.workingDay>;
export type UpdateWorkingDayInput = Partial<CreateWorkingDayInput>;

export async function createWorkingDay(data: CreateWorkingDayInput) {
	const [result] = await db.insert(schema.workingDay).values(data).returning();
	return result;
}

export async function createManyWorkingDays(data: CreateWorkingDayInput[]) {
	return await db.insert(schema.workingDay).values(data).returning();
}

export async function updateWorkingDay(id: string, data: UpdateWorkingDayInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.workingDay).set(updateData).where(eq(schema.workingDay.id, id)).returning();
	return result;
}

export async function updateManyWorkingDays(ids: string[], data: UpdateWorkingDayInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.workingDay).set(updateData).where(inArray(schema.workingDay.id, ids)).returning();
}

export async function deleteWorkingDay(id: string) {
	const [result] = await db.delete(schema.workingDay).where(eq(schema.workingDay.id, id)).returning();
	return result;
}

// ============ Staff Mutations ============

export type Staff = InferSelectModel<typeof schema.staff>;
export type CreateStaffInput = InferInsertModel<typeof schema.staff>;
export type UpdateStaffInput = Partial<CreateStaffInput>;

export async function createStaff(data: CreateStaffInput) {
	const [result] = await db.insert(schema.staff).values(data).returning();
	return result;
}

export async function createManyStaffs(data: CreateStaffInput[]) {
	return await db.insert(schema.staff).values(data).returning();
}

export async function updateStaff(id: string, data: UpdateStaffInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.staff).set(updateData).where(eq(schema.staff.id, id)).returning();
	return result;
}

export async function updateManyStaffs(ids: string[], data: UpdateStaffInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.staff).set(updateData).where(inArray(schema.staff.id, ids)).returning();
}

export async function deleteStaff(id: string) {
	const [result] = await db.delete(schema.staff).where(eq(schema.staff.id, id)).returning();
	return result;
}

export async function softDeleteStaff(id: string) {
	const [result] = await db
		.update(schema.staff)
		.set({ deletedAt: new Date() })
		.where(eq(schema.staff.id, id))
		.returning();
	return result;
}

export async function restoreStaff(id: string) {
	const [result] = await db.update(schema.staff).set({ deletedAt: null }).where(eq(schema.staff.id, id)).returning();
	return result;
}

// ============ Patient Mutations ============

export type Patient = InferSelectModel<typeof schema.patient>;
export type CreatePatientInput = InferInsertModel<typeof schema.patient>;
export type UpdatePatientInput = Partial<CreatePatientInput>;

export async function createPatient(data: CreatePatientInput) {
	const [result] = await db.insert(schema.patient).values(data).returning();
	return result;
}

export async function createManyPatients(data: CreatePatientInput[]) {
	return await db.insert(schema.patient).values(data).returning();
}

export async function updatePatient(id: string, data: UpdatePatientInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.patient).set(updateData).where(eq(schema.patient.id, id)).returning();
	return result;
}

export async function updateManyPatients(ids: string[], data: UpdatePatientInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.patient).set(updateData).where(inArray(schema.patient.id, ids)).returning();
}

export async function deletePatient(id: string) {
	const [result] = await db.delete(schema.patient).where(eq(schema.patient.id, id)).returning();
	return result;
}

export async function softDeletePatient(id: string) {
	const [result] = await db
		.update(schema.patient)
		.set({ deletedAt: new Date() })
		.where(eq(schema.patient.id, id))
		.returning();
	return result;
}

export async function restorePatient(id: string) {
	const [result] = await db
		.update(schema.patient)
		.set({ deletedAt: null })
		.where(eq(schema.patient.id, id))
		.returning();
	return result;
}

// ============ Appointment Mutations ============

export type Appointment = InferSelectModel<typeof schema.appointment>;
export type CreateAppointmentInput = InferInsertModel<typeof schema.appointment>;
export type UpdateAppointmentInput = Partial<CreateAppointmentInput>;

export async function createAppointment(data: CreateAppointmentInput) {
	const [result] = await db.insert(schema.appointment).values(data).returning();
	return result;
}

export async function createManyAppointments(data: CreateAppointmentInput[]) {
	return await db.insert(schema.appointment).values(data).returning();
}

export async function updateAppointment(id: string, data: UpdateAppointmentInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.appointment)
		.set(updateData)
		.where(eq(schema.appointment.id, id))
		.returning();
	return result;
}

export async function updateManyAppointments(ids: string[], data: UpdateAppointmentInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.appointment).set(updateData).where(inArray(schema.appointment.id, ids)).returning();
}

export async function deleteAppointment(id: string) {
	const [result] = await db.delete(schema.appointment).where(eq(schema.appointment.id, id)).returning();
	return result;
}

export async function softDeleteAppointment(id: string) {
	const [result] = await db
		.update(schema.appointment)
		.set({ deletedAt: new Date() })
		.where(eq(schema.appointment.id, id))
		.returning();
	return result;
}

export async function restoreAppointment(id: string) {
	const [result] = await db
		.update(schema.appointment)
		.set({ deletedAt: null })
		.where(eq(schema.appointment.id, id))
		.returning();
	return result;
}

// ============ MedicalRecord Mutations ============

export type MedicalRecord = InferSelectModel<typeof schema.medicalRecord>;
export type CreateMedicalRecordInput = InferInsertModel<typeof schema.medicalRecord>;
export type UpdateMedicalRecordInput = Partial<CreateMedicalRecordInput>;

export async function createMedicalRecord(data: CreateMedicalRecordInput) {
	const [result] = await db.insert(schema.medicalRecord).values(data).returning();
	return result;
}

export async function createManyMedicalRecords(data: CreateMedicalRecordInput[]) {
	return await db.insert(schema.medicalRecord).values(data).returning();
}

export async function updateMedicalRecord(id: string, data: UpdateMedicalRecordInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.medicalRecord)
		.set(updateData)
		.where(eq(schema.medicalRecord.id, id))
		.returning();
	return result;
}

export async function updateManyMedicalRecords(ids: string[], data: UpdateMedicalRecordInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.medicalRecord)
		.set(updateData)
		.where(inArray(schema.medicalRecord.id, ids))
		.returning();
}

export async function deleteMedicalRecord(id: string) {
	const [result] = await db.delete(schema.medicalRecord).where(eq(schema.medicalRecord.id, id)).returning();
	return result;
}

export async function softDeleteMedicalRecord(id: string) {
	const [result] = await db
		.update(schema.medicalRecord)
		.set({ deletedAt: new Date() })
		.where(eq(schema.medicalRecord.id, id))
		.returning();
	return result;
}

export async function restoreMedicalRecord(id: string) {
	const [result] = await db
		.update(schema.medicalRecord)
		.set({ deletedAt: null })
		.where(eq(schema.medicalRecord.id, id))
		.returning();
	return result;
}

// ============ Diagnosis Mutations ============

export type Diagnosis = InferSelectModel<typeof schema.diagnosis>;
export type CreateDiagnosisInput = InferInsertModel<typeof schema.diagnosis>;
export type UpdateDiagnosisInput = Partial<CreateDiagnosisInput>;

export async function createDiagnosis(data: CreateDiagnosisInput) {
	const [result] = await db.insert(schema.diagnosis).values(data).returning();
	return result;
}

export async function createManyDiagnosiss(data: CreateDiagnosisInput[]) {
	return await db.insert(schema.diagnosis).values(data).returning();
}

export async function updateDiagnosis(id: string, data: UpdateDiagnosisInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.diagnosis).set(updateData).where(eq(schema.diagnosis.id, id)).returning();
	return result;
}

export async function updateManyDiagnosiss(ids: string[], data: UpdateDiagnosisInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.diagnosis).set(updateData).where(inArray(schema.diagnosis.id, ids)).returning();
}

export async function deleteDiagnosis(id: string) {
	const [result] = await db.delete(schema.diagnosis).where(eq(schema.diagnosis.id, id)).returning();
	return result;
}

export async function softDeleteDiagnosis(id: string) {
	const [result] = await db
		.update(schema.diagnosis)
		.set({ deletedAt: new Date() })
		.where(eq(schema.diagnosis.id, id))
		.returning();
	return result;
}

export async function restoreDiagnosis(id: string) {
	const [result] = await db
		.update(schema.diagnosis)
		.set({ deletedAt: null })
		.where(eq(schema.diagnosis.id, id))
		.returning();
	return result;
}

// ============ VitalSign Mutations ============

export type VitalSign = InferSelectModel<typeof schema.vitalSign>;
export type CreateVitalSignInput = InferInsertModel<typeof schema.vitalSign>;
export type UpdateVitalSignInput = Partial<CreateVitalSignInput>;

export async function createVitalSign(data: CreateVitalSignInput) {
	const [result] = await db.insert(schema.vitalSign).values(data).returning();
	return result;
}

export async function createManyVitalSigns(data: CreateVitalSignInput[]) {
	return await db.insert(schema.vitalSign).values(data).returning();
}

export async function updateVitalSign(id: string, data: UpdateVitalSignInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.vitalSign).set(updateData).where(eq(schema.vitalSign.id, id)).returning();
	return result;
}

export async function updateManyVitalSigns(ids: string[], data: UpdateVitalSignInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.vitalSign).set(updateData).where(inArray(schema.vitalSign.id, ids)).returning();
}

export async function deleteVitalSign(id: string) {
	const [result] = await db.delete(schema.vitalSign).where(eq(schema.vitalSign.id, id)).returning();
	return result;
}

// ============ GrowthRecord Mutations ============

export type GrowthRecord = InferSelectModel<typeof schema.growthRecord>;
export type CreateGrowthRecordInput = InferInsertModel<typeof schema.growthRecord>;
export type UpdateGrowthRecordInput = Partial<CreateGrowthRecordInput>;

export async function createGrowthRecord(data: CreateGrowthRecordInput) {
	const [result] = await db.insert(schema.growthRecord).values(data).returning();
	return result;
}

export async function createManyGrowthRecords(data: CreateGrowthRecordInput[]) {
	return await db.insert(schema.growthRecord).values(data).returning();
}

export async function updateGrowthRecord(id: string, data: UpdateGrowthRecordInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.growthRecord)
		.set(updateData)
		.where(eq(schema.growthRecord.id, id))
		.returning();
	return result;
}

export async function updateManyGrowthRecords(ids: string[], data: UpdateGrowthRecordInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.growthRecord).set(updateData).where(inArray(schema.growthRecord.id, ids)).returning();
}

export async function deleteGrowthRecord(id: string) {
	const [result] = await db.delete(schema.growthRecord).where(eq(schema.growthRecord.id, id)).returning();
	return result;
}

// ============ Immunization Mutations ============

export type Immunization = InferSelectModel<typeof schema.immunization>;
export type CreateImmunizationInput = InferInsertModel<typeof schema.immunization>;
export type UpdateImmunizationInput = Partial<CreateImmunizationInput>;

export async function createImmunization(data: CreateImmunizationInput) {
	const [result] = await db.insert(schema.immunization).values(data).returning();
	return result;
}

export async function createManyImmunizations(data: CreateImmunizationInput[]) {
	return await db.insert(schema.immunization).values(data).returning();
}

export async function updateImmunization(id: string, data: UpdateImmunizationInput) {
	const updateData = { ...data };

	const [result] = await db
		.update(schema.immunization)
		.set(updateData)
		.where(eq(schema.immunization.id, id))
		.returning();
	return result;
}

export async function updateManyImmunizations(ids: string[], data: UpdateImmunizationInput) {
	const updateData = { ...data };

	return await db.update(schema.immunization).set(updateData).where(inArray(schema.immunization.id, ids)).returning();
}

export async function deleteImmunization(id: string) {
	const [result] = await db.delete(schema.immunization).where(eq(schema.immunization.id, id)).returning();
	return result;
}

export async function softDeleteImmunization(id: string) {
	const [result] = await db
		.update(schema.immunization)
		.set({ deletedAt: new Date() })
		.where(eq(schema.immunization.id, id))
		.returning();
	return result;
}

export async function restoreImmunization(id: string) {
	const [result] = await db
		.update(schema.immunization)
		.set({ deletedAt: null })
		.where(eq(schema.immunization.id, id))
		.returning();
	return result;
}

// ============ Service Mutations ============

export type Service = InferSelectModel<typeof schema.service>;
export type CreateServiceInput = InferInsertModel<typeof schema.service>;
export type UpdateServiceInput = Partial<CreateServiceInput>;

export async function createService(data: CreateServiceInput) {
	const [result] = await db.insert(schema.service).values(data).returning();
	return result;
}

export async function createManyServices(data: CreateServiceInput[]) {
	return await db.insert(schema.service).values(data).returning();
}

export async function updateService(id: string, data: UpdateServiceInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.service).set(updateData).where(eq(schema.service.id, id)).returning();
	return result;
}

export async function updateManyServices(ids: string[], data: UpdateServiceInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.service).set(updateData).where(inArray(schema.service.id, ids)).returning();
}

export async function deleteService(id: string) {
	const [result] = await db.delete(schema.service).where(eq(schema.service.id, id)).returning();
	return result;
}

export async function softDeleteService(id: string) {
	const [result] = await db
		.update(schema.service)
		.set({ deletedAt: new Date() })
		.where(eq(schema.service.id, id))
		.returning();
	return result;
}

export async function restoreService(id: string) {
	const [result] = await db
		.update(schema.service)
		.set({ deletedAt: null })
		.where(eq(schema.service.id, id))
		.returning();
	return result;
}

// ============ LabTest Mutations ============

export type LabTest = InferSelectModel<typeof schema.labTest>;
export type CreateLabTestInput = InferInsertModel<typeof schema.labTest>;
export type UpdateLabTestInput = Partial<CreateLabTestInput>;

export async function createLabTest(data: CreateLabTestInput) {
	const [result] = await db.insert(schema.labTest).values(data).returning();
	return result;
}

export async function createManyLabTests(data: CreateLabTestInput[]) {
	return await db.insert(schema.labTest).values(data).returning();
}

export async function updateLabTest(id: string, data: UpdateLabTestInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.labTest).set(updateData).where(eq(schema.labTest.id, id)).returning();
	return result;
}

export async function updateManyLabTests(ids: string[], data: UpdateLabTestInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.labTest).set(updateData).where(inArray(schema.labTest.id, ids)).returning();
}

export async function deleteLabTest(id: string) {
	const [result] = await db.delete(schema.labTest).where(eq(schema.labTest.id, id)).returning();
	return result;
}

// ============ Payment Mutations ============

export type Payment = InferSelectModel<typeof schema.payment>;
export type CreatePaymentInput = InferInsertModel<typeof schema.payment>;
export type UpdatePaymentInput = Partial<CreatePaymentInput>;

export async function createPayment(data: CreatePaymentInput) {
	const [result] = await db.insert(schema.payment).values(data).returning();
	return result;
}

export async function createManyPayments(data: CreatePaymentInput[]) {
	return await db.insert(schema.payment).values(data).returning();
}

export async function updatePayment(id: string, data: UpdatePaymentInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.payment).set(updateData).where(eq(schema.payment.id, id)).returning();
	return result;
}

export async function updateManyPayments(ids: string[], data: UpdatePaymentInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.payment).set(updateData).where(inArray(schema.payment.id, ids)).returning();
}

export async function deletePayment(id: string) {
	const [result] = await db.delete(schema.payment).where(eq(schema.payment.id, id)).returning();
	return result;
}

export async function softDeletePayment(id: string) {
	const [result] = await db
		.update(schema.payment)
		.set({ deletedAt: new Date() })
		.where(eq(schema.payment.id, id))
		.returning();
	return result;
}

export async function restorePayment(id: string) {
	const [result] = await db
		.update(schema.payment)
		.set({ deletedAt: null })
		.where(eq(schema.payment.id, id))
		.returning();
	return result;
}

// ============ PatientBill Mutations ============

export type PatientBill = InferSelectModel<typeof schema.patientBill>;
export type CreatePatientBillInput = InferInsertModel<typeof schema.patientBill>;
export type UpdatePatientBillInput = Partial<CreatePatientBillInput>;

export async function createPatientBill(data: CreatePatientBillInput) {
	const [result] = await db.insert(schema.patientBill).values(data).returning();
	return result;
}

export async function createManyPatientBills(data: CreatePatientBillInput[]) {
	return await db.insert(schema.patientBill).values(data).returning();
}

export async function updatePatientBill(id: string, data: UpdatePatientBillInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.patientBill)
		.set(updateData)
		.where(eq(schema.patientBill.id, id))
		.returning();
	return result;
}

export async function updateManyPatientBills(ids: string[], data: UpdatePatientBillInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.patientBill).set(updateData).where(inArray(schema.patientBill.id, ids)).returning();
}

export async function deletePatientBill(id: string) {
	const [result] = await db.delete(schema.patientBill).where(eq(schema.patientBill.id, id)).returning();
	return result;
}

// ============ Reminder Mutations ============

export type Reminder = InferSelectModel<typeof schema.reminder>;
export type CreateReminderInput = InferInsertModel<typeof schema.reminder>;
export type UpdateReminderInput = Partial<CreateReminderInput>;

export async function createReminder(data: CreateReminderInput) {
	const [result] = await db.insert(schema.reminder).values(data).returning();
	return result;
}

export async function createManyReminders(data: CreateReminderInput[]) {
	return await db.insert(schema.reminder).values(data).returning();
}

export async function updateReminder(id: string, data: UpdateReminderInput) {
	const updateData = { ...data };

	const [result] = await db.update(schema.reminder).set(updateData).where(eq(schema.reminder.id, id)).returning();
	return result;
}

export async function updateManyReminders(ids: string[], data: UpdateReminderInput) {
	const updateData = { ...data };

	return await db.update(schema.reminder).set(updateData).where(inArray(schema.reminder.id, ids)).returning();
}

export async function deleteReminder(id: string) {
	const [result] = await db.delete(schema.reminder).where(eq(schema.reminder.id, id)).returning();
	return result;
}

// ============ ClinicSetting Mutations ============

export type ClinicSetting = InferSelectModel<typeof schema.clinicSetting>;
export type CreateClinicSettingInput = InferInsertModel<typeof schema.clinicSetting>;
export type UpdateClinicSettingInput = Partial<CreateClinicSettingInput>;

export async function createClinicSetting(data: CreateClinicSettingInput) {
	const [result] = await db.insert(schema.clinicSetting).values(data).returning();
	return result;
}

export async function createManyClinicSettings(data: CreateClinicSettingInput[]) {
	return await db.insert(schema.clinicSetting).values(data).returning();
}

export async function updateClinicSetting(id: string, data: UpdateClinicSettingInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.clinicSetting)
		.set(updateData)
		.where(eq(schema.clinicSetting.id, id))
		.returning();
	return result;
}

export async function updateManyClinicSettings(ids: string[], data: UpdateClinicSettingInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.clinicSetting)
		.set(updateData)
		.where(inArray(schema.clinicSetting.id, ids))
		.returning();
}

export async function deleteClinicSetting(id: string) {
	const [result] = await db.delete(schema.clinicSetting).where(eq(schema.clinicSetting.id, id)).returning();
	return result;
}

// ============ Prescriptions Mutations ============

export type Prescriptions = InferSelectModel<typeof schema.prescription>;
export type CreatePrescriptionsInput = InferInsertModel<typeof schema.prescription>;
export type UpdatePrescriptionsInput = Partial<CreatePrescriptionsInput>;

export async function createPrescriptions(data: CreatePrescriptionsInput) {
	const [result] = await db.insert(schema.prescription).values(data).returning();
	return result;
}

export async function createManyPrescriptionss(data: CreatePrescriptionsInput[]) {
	return await db.insert(schema.prescription).values(data).returning();
}

export async function updatePrescriptions(id: string, data: UpdatePrescriptionsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.prescription)
		.set(updateData)
		.where(eq(schema.prescription.id, id))
		.returning();
	return result;
}

export async function updateManyPrescriptionss(ids: string[], data: UpdatePrescriptionsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.prescription).set(updateData).where(inArray(schema.prescription.id, ids)).returning();
}

export async function deletePrescriptions(id: string) {
	const [result] = await db.delete(schema.prescription).where(eq(schema.prescription.id, id)).returning();
	return result;
}

// ============ WhoGrowthStandards Mutations ============

export type WhoGrowthStandards = InferSelectModel<typeof schema.whoGrowthStandard>;
export type CreateWhoGrowthStandardsInput = InferInsertModel<typeof schema.whoGrowthStandard>;
export type UpdateWhoGrowthStandardsInput = Partial<CreateWhoGrowthStandardsInput>;

export async function createWhoGrowthStandards(data: CreateWhoGrowthStandardsInput) {
	const [result] = await db.insert(schema.whoGrowthStandard).values(data).returning();
	return result;
}

export async function createManyWhoGrowthStandardss(data: CreateWhoGrowthStandardsInput[]) {
	return await db.insert(schema.whoGrowthStandard).values(data).returning();
}

export async function updateWhoGrowthStandards(id: string, data: UpdateWhoGrowthStandardsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.whoGrowthStandard)
		.set(updateData)
		.where(eq(schema.whoGrowthStandard.id, id))
		.returning();
	return result;
}

export async function updateManyWhoGrowthStandardss(ids: string[], data: UpdateWhoGrowthStandardsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.whoGrowthStandard)
		.set(updateData)
		.where(inArray(schema.whoGrowthStandard.id, ids))
		.returning();
}

export async function deleteWhoGrowthStandards(id: string) {
	const [result] = await db.delete(schema.whoGrowthStandard).where(eq(schema.whoGrowthStandard.id, id)).returning();
	return result;
}

// ============ Rating Mutations ============

export type Rating = InferSelectModel<typeof schema.rating>;
export type CreateRatingInput = InferInsertModel<typeof schema.rating>;
export type UpdateRatingInput = Partial<CreateRatingInput>;

export async function createRating(data: CreateRatingInput) {
	const [result] = await db.insert(schema.rating).values(data).returning();
	return result;
}

export async function createManyRatings(data: CreateRatingInput[]) {
	return await db.insert(schema.rating).values(data).returning();
}

export async function updateRating(id: string, data: UpdateRatingInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.rating)
		.set(updateData)
		.where(eq(schema.rating.id, Number(id)))
		.returning();
	return result;
}

export async function updateManyRatings(ids: string[], data: UpdateRatingInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.rating)
		.set(updateData)
		.where(inArray(schema.rating.id, ids.map(Number)))
		.returning();
}

export async function deleteRating(id: string) {
	const [result] = await db
		.delete(schema.rating)
		.where(eq(schema.rating.id, Number(id)))
		.returning();
	return result;
}

// ============ Drugs Mutations ============

export type Drugs = InferSelectModel<typeof schema.drug>;
export type CreateDrugsInput = InferInsertModel<typeof schema.drug>;
export type UpdateDrugsInput = Partial<CreateDrugsInput>;

export async function createDrugs(data: CreateDrugsInput) {
	const [result] = await db.insert(schema.drug).values(data).returning();
	return result;
}

export async function createManyDrugss(data: CreateDrugsInput[]) {
	return await db.insert(schema.drug).values(data).returning();
}

export async function updateDrugs(id: string, data: UpdateDrugsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db.update(schema.drug).set(updateData).where(eq(schema.drug.id, id)).returning();
	return result;
}

export async function updateManyDrugss(ids: string[], data: UpdateDrugsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.drug).set(updateData).where(inArray(schema.drug.id, ids)).returning();
}

export async function deleteDrugs(id: string) {
	const [result] = await db.delete(schema.drug).where(eq(schema.drug.id, id)).returning();
	return result;
}

// ============ DoseGuidelines Mutations ============

export type DoseGuidelines = InferSelectModel<typeof schema.doseGuideline>;
export type CreateDoseGuidelinesInput = InferInsertModel<typeof schema.doseGuideline>;
export type UpdateDoseGuidelinesInput = Partial<CreateDoseGuidelinesInput>;

export async function createDoseGuidelines(data: CreateDoseGuidelinesInput) {
	const [result] = await db.insert(schema.doseGuideline).values(data).returning();
	return result;
}

export async function createManyDoseGuideliness(data: CreateDoseGuidelinesInput[]) {
	return await db.insert(schema.doseGuideline).values(data).returning();
}

export async function updateDoseGuidelines(id: string, data: UpdateDoseGuidelinesInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.doseGuideline)
		.set(updateData)
		.where(eq(schema.doseGuideline.id, id))
		.returning();
	return result;
}

export async function updateManyDoseGuideliness(ids: string[], data: UpdateDoseGuidelinesInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.doseGuideline)
		.set(updateData)
		.where(inArray(schema.doseGuideline.id, ids))
		.returning();
}

export async function deleteDoseGuidelines(id: string) {
	const [result] = await db.delete(schema.doseGuideline).where(eq(schema.doseGuideline.id, id)).returning();
	return result;
}

// ============ PrescribedItems Mutations ============

export type PrescribedItems = InferSelectModel<typeof schema.prescribedItem>;
export type CreatePrescribedItemsInput = InferInsertModel<typeof schema.prescribedItem>;
export type UpdatePrescribedItemsInput = Partial<CreatePrescribedItemsInput>;

export async function createPrescribedItems(data: CreatePrescribedItemsInput) {
	const [result] = await db.insert(schema.prescribedItem).values(data).returning();
	return result;
}

export async function createManyPrescribedItemss(data: CreatePrescribedItemsInput[]) {
	return await db.insert(schema.prescribedItem).values(data).returning();
}

export async function updatePrescribedItems(id: string, data: UpdatePrescribedItemsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.prescribedItem)
		.set(updateData)
		.where(eq(schema.prescribedItem.id, id))
		.returning();
	return result;
}

export async function updateManyPrescribedItemss(ids: string[], data: UpdatePrescribedItemsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.prescribedItem)
		.set(updateData)
		.where(inArray(schema.prescribedItem.id, ids))
		.returning();
}

export async function deletePrescribedItems(id: string) {
	const [result] = await db.delete(schema.prescribedItem).where(eq(schema.prescribedItem.id, id)).returning();
	return result;
}

// ============ FilesUpload Mutations ============

export type FilesUpload = InferSelectModel<typeof schema.fileUpload>;
export type CreateFilesUploadInput = InferInsertModel<typeof schema.fileUpload>;
export type UpdateFilesUploadInput = Partial<CreateFilesUploadInput>;

export async function createFilesUpload(data: CreateFilesUploadInput) {
	const [result] = await db.insert(schema.fileUpload).values(data).returning();
	return result;
}

export async function createManyFilesUploads(data: CreateFilesUploadInput[]) {
	return await db.insert(schema.fileUpload).values(data).returning();
}

export async function updateFilesUpload(id: string, data: UpdateFilesUploadInput) {
	const updateData = { ...data };

	const [result] = await db.update(schema.fileUpload).set(updateData).where(eq(schema.fileUpload.id, id)).returning();
	return result;
}

export async function updateManyFilesUploads(ids: string[], data: UpdateFilesUploadInput) {
	const updateData = { ...data };

	return await db.update(schema.fileUpload).set(updateData).where(inArray(schema.fileUpload.id, ids)).returning();
}

export async function deleteFilesUpload(id: string) {
	const [result] = await db.delete(schema.fileUpload).where(eq(schema.fileUpload.id, id)).returning();
	return result;
}

// ============ Guardians Mutations ============

export type Guardians = InferSelectModel<typeof schema.guardian>;
export type CreateGuardiansInput = InferInsertModel<typeof schema.guardian>;
export type UpdateGuardiansInput = Partial<CreateGuardiansInput>;

export async function createGuardians(data: CreateGuardiansInput) {
	const [result] = await db.insert(schema.guardian).values(data).returning();
	return result;
}

export async function createManyGuardianss(data: CreateGuardiansInput[]) {
	return await db.insert(schema.guardian).values(data).returning();
}

export async function updateGuardians(id: string, data: UpdateGuardiansInput) {
	const updateData = { ...data };

	const [result] = await db.update(schema.guardian).set(updateData).where(eq(schema.guardian.id, id)).returning();
	return result;
}

export async function updateManyGuardianss(ids: string[], data: UpdateGuardiansInput) {
	const updateData = { ...data };

	return await db.update(schema.guardian).set(updateData).where(inArray(schema.guardian.id, ids)).returning();
}

export async function deleteGuardians(id: string) {
	const [result] = await db.delete(schema.guardian).where(eq(schema.guardian.id, id)).returning();
	return result;
}

// ============ FeedingLogs Mutations ============

export type FeedingLogs = InferSelectModel<typeof schema.feedingLog>;
export type CreateFeedingLogsInput = InferInsertModel<typeof schema.feedingLog>;
export type UpdateFeedingLogsInput = Partial<CreateFeedingLogsInput>;

export async function createFeedingLogs(data: CreateFeedingLogsInput) {
	const [result] = await db.insert(schema.feedingLog).values(data).returning();
	return result;
}

export async function createManyFeedingLogss(data: CreateFeedingLogsInput[]) {
	return await db.insert(schema.feedingLog).values(data).returning();
}

export async function updateFeedingLogs(id: string, data: UpdateFeedingLogsInput) {
	const updateData = { ...data };

	const [result] = await db.update(schema.feedingLog).set(updateData).where(eq(schema.feedingLog.id, id)).returning();
	return result;
}

export async function updateManyFeedingLogss(ids: string[], data: UpdateFeedingLogsInput) {
	const updateData = { ...data };

	return await db.update(schema.feedingLog).set(updateData).where(inArray(schema.feedingLog.id, ids)).returning();
}

export async function deleteFeedingLogs(id: string) {
	const [result] = await db.delete(schema.feedingLog).where(eq(schema.feedingLog.id, id)).returning();
	return result;
}

// ============ Notifications Mutations ============

export type Notifications = InferSelectModel<typeof schema.notification>;
export type CreateNotificationsInput = InferInsertModel<typeof schema.notification>;
export type UpdateNotificationsInput = Partial<CreateNotificationsInput>;

export async function createNotifications(data: CreateNotificationsInput) {
	const [result] = await db.insert(schema.notification).values(data).returning();
	return result;
}

export async function createManyNotificationss(data: CreateNotificationsInput[]) {
	return await db.insert(schema.notification).values(data).returning();
}

export async function updateNotifications(id: string, data: UpdateNotificationsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.notification)
		.set(updateData)
		.where(eq(schema.notification.id, id))
		.returning();
	return result;
}

export async function updateManyNotificationss(ids: string[], data: UpdateNotificationsInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.notification).set(updateData).where(inArray(schema.notification.id, ids)).returning();
}

export async function deleteNotifications(id: string) {
	const [result] = await db.delete(schema.notification).where(eq(schema.notification.id, id)).returning();
	return result;
}

// ============ DevelopmentalMilestones Mutations ============

export type DevelopmentalMilestones = InferSelectModel<typeof schema.developmentalMilestones>;
export type CreateDevelopmentalMilestonesInput = InferInsertModel<typeof schema.developmentalMilestones>;
export type UpdateDevelopmentalMilestonesInput = Partial<CreateDevelopmentalMilestonesInput>;

export async function createDevelopmentalMilestones(data: CreateDevelopmentalMilestonesInput) {
	const [result] = await db.insert(schema.developmentalMilestones).values(data).returning();
	return result;
}

export async function createManyDevelopmentalMilestoness(data: CreateDevelopmentalMilestonesInput[]) {
	return await db.insert(schema.developmentalMilestones).values(data).returning();
}

export async function updateDevelopmentalMilestones(id: string, data: UpdateDevelopmentalMilestonesInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.developmentalMilestones)
		.set(updateData)
		.where(eq(schema.developmentalMilestones.id, Number(id)))
		.returning();
	return result;
}

export async function updateManyDevelopmentalMilestoness(ids: string[], data: UpdateDevelopmentalMilestonesInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.developmentalMilestones)
		.set(updateData)
		.where(inArray(schema.developmentalMilestones.id, ids.map(Number)))
		.returning();
}

export async function deleteDevelopmentalMilestones(id: string) {
	const [result] = await db
		.delete(schema.developmentalMilestones)
		.where(eq(schema.developmentalMilestones.id, Number(id)))
		.returning();
	return result;
}

// ============ DevelopmentalCheck Mutations ============

export type DevelopmentalCheck = InferSelectModel<typeof schema.developmentalCheck>;
export type CreateDevelopmentalCheckInput = InferInsertModel<typeof schema.developmentalCheck>;
export type UpdateDevelopmentalCheckInput = Partial<CreateDevelopmentalCheckInput>;

export async function createDevelopmentalCheck(data: CreateDevelopmentalCheckInput) {
	const [result] = await db.insert(schema.developmentalCheck).values(data).returning();
	return result;
}

export async function createManyDevelopmentalChecks(data: CreateDevelopmentalCheckInput[]) {
	return await db.insert(schema.developmentalCheck).values(data).returning();
}

export async function updateDevelopmentalCheck(id: string, data: UpdateDevelopmentalCheckInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.developmentalCheck)
		.set(updateData)
		.where(eq(schema.developmentalCheck.id, id))
		.returning();
	return result;
}

export async function updateManyDevelopmentalChecks(ids: string[], data: UpdateDevelopmentalCheckInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.developmentalCheck)
		.set(updateData)
		.where(inArray(schema.developmentalCheck.id, ids))
		.returning();
}

export async function deleteDevelopmentalCheck(id: string) {
	const [result] = await db.delete(schema.developmentalCheck).where(eq(schema.developmentalCheck.id, id)).returning();
	return result;
}

// ============ MedicationDispenses Mutations ============

export type MedicationDispenses = InferSelectModel<typeof schema.medicationDispense>;
export type CreateMedicationDispensesInput = InferInsertModel<typeof schema.medicationDispense>;
export type UpdateMedicationDispensesInput = Partial<CreateMedicationDispensesInput>;

export async function createMedicationDispenses(data: CreateMedicationDispensesInput) {
	const [result] = await db.insert(schema.medicationDispense).values(data).returning();
	return result;
}

export async function createManyMedicationDispensess(data: CreateMedicationDispensesInput[]) {
	return await db.insert(schema.medicationDispense).values(data).returning();
}

export async function updateMedicationDispenses(id: string, data: UpdateMedicationDispensesInput) {
	const updateData = { ...data };

	const [result] = await db
		.update(schema.medicationDispense)
		.set(updateData)
		.where(eq(schema.medicationDispense.id, id))
		.returning();
	return result;
}

export async function updateManyMedicationDispensess(ids: string[], data: UpdateMedicationDispensesInput) {
	const updateData = { ...data };

	return await db
		.update(schema.medicationDispense)
		.set(updateData)
		.where(inArray(schema.medicationDispense.id, ids))
		.returning();
}

export async function deleteMedicationDispenses(id: string) {
	const [result] = await db.delete(schema.medicationDispense).where(eq(schema.medicationDispense.id, id)).returning();
	return result;
}

// ============ PrescriptionLogs Mutations ============

export type PrescriptionLogs = InferSelectModel<typeof schema.prescriptionLog>;
export type CreatePrescriptionLogsInput = InferInsertModel<typeof schema.prescriptionLog>;
export type UpdatePrescriptionLogsInput = Partial<CreatePrescriptionLogsInput>;

export async function createPrescriptionLogs(data: CreatePrescriptionLogsInput) {
	const [result] = await db.insert(schema.prescriptionLog).values(data).returning();
	return result;
}

export async function createManyPrescriptionLogss(data: CreatePrescriptionLogsInput[]) {
	return await db.insert(schema.prescriptionLog).values(data).returning();
}

export async function updatePrescriptionLogs(id: string, data: UpdatePrescriptionLogsInput) {
	const updateData = { ...data };

	const [result] = await db
		.update(schema.prescriptionLog)
		.set(updateData)
		.where(eq(schema.prescriptionLog.id, id))
		.returning();
	return result;
}

export async function updateManyPrescriptionLogss(ids: string[], data: UpdatePrescriptionLogsInput) {
	const updateData = { ...data };

	return await db
		.update(schema.prescriptionLog)
		.set(updateData)
		.where(inArray(schema.prescriptionLog.id, ids))
		.returning();
}

export async function deletePrescriptionLogs(id: string) {
	const [result] = await db.delete(schema.prescriptionLog).where(eq(schema.prescriptionLog.id, id)).returning();
	return result;
}

// ============ VaccineSchedule Mutations ============

export type VaccineSchedule = InferSelectModel<typeof schema.vaccineSchedule>;
export type CreateVaccineScheduleInput = InferInsertModel<typeof schema.vaccineSchedule>;
export type UpdateVaccineScheduleInput = Partial<CreateVaccineScheduleInput>;

export async function createVaccineSchedule(data: CreateVaccineScheduleInput) {
	const [result] = await db.insert(schema.vaccineSchedule).values(data).returning();
	return result;
}

export async function createManyVaccineSchedules(data: CreateVaccineScheduleInput[]) {
	return await db.insert(schema.vaccineSchedule).values(data).returning();
}

export async function updateVaccineSchedule(id: string, data: UpdateVaccineScheduleInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.vaccineSchedule)
		.set(updateData)
		.where(eq(schema.vaccineSchedule.id, id))
		.returning();
	return result;
}

export async function updateManyVaccineSchedules(ids: string[], data: UpdateVaccineScheduleInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.vaccineSchedule)
		.set(updateData)
		.where(inArray(schema.vaccineSchedule.id, ids))
		.returning();
}

export async function deleteVaccineSchedule(id: string) {
	const [result] = await db.delete(schema.vaccineSchedule).where(eq(schema.vaccineSchedule.id, id)).returning();
	return result;
}

export async function softDeleteVaccineSchedule(id: string) {
	const [result] = await db
		.update(schema.vaccineSchedule)
		.set({ isDeleted: true })
		.where(eq(schema.vaccineSchedule.id, id))
		.returning();
	return result;
}

export async function restoreVaccineSchedule(id: string) {
	const [result] = await db
		.update(schema.vaccineSchedule)
		.set({ isDeleted: null })
		.where(eq(schema.vaccineSchedule.id, id))
		.returning();
	return result;
}

// ============ AdverseEvent Mutations ============

export type AdverseEvent = InferSelectModel<typeof schema.adverseEvent>;
export type CreateAdverseEventInput = InferInsertModel<typeof schema.adverseEvent>;
export type UpdateAdverseEventInput = Partial<CreateAdverseEventInput>;

export async function createAdverseEvent(data: CreateAdverseEventInput) {
	const [result] = await db.insert(schema.adverseEvent).values(data).returning();
	return result;
}

export async function createManyAdverseEvents(data: CreateAdverseEventInput[]) {
	return await db.insert(schema.adverseEvent).values(data).returning();
}

export async function updateAdverseEvent(id: string, data: UpdateAdverseEventInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.adverseEvent)
		.set(updateData)
		.where(eq(schema.adverseEvent.id, id))
		.returning();
	return result;
}

export async function updateManyAdverseEvents(ids: string[], data: UpdateAdverseEventInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db.update(schema.adverseEvent).set(updateData).where(inArray(schema.adverseEvent.id, ids)).returning();
}

export async function deleteAdverseEvent(id: string) {
	const [result] = await db.delete(schema.adverseEvent).where(eq(schema.adverseEvent.id, id)).returning();
	return result;
}

// ============ VaccineInventory Mutations ============

export type VaccineInventory = InferSelectModel<typeof schema.vaccineInventory>;
export type CreateVaccineInventoryInput = InferInsertModel<typeof schema.vaccineInventory>;
export type UpdateVaccineInventoryInput = Partial<CreateVaccineInventoryInput>;

export async function createVaccineInventory(data: CreateVaccineInventoryInput) {
	const [result] = await db.insert(schema.vaccineInventory).values(data).returning();
	return result;
}

export async function createManyVaccineInventorys(data: CreateVaccineInventoryInput[]) {
	return await db.insert(schema.vaccineInventory).values(data).returning();
}

export async function updateVaccineInventory(id: string, data: UpdateVaccineInventoryInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	const [result] = await db
		.update(schema.vaccineInventory)
		.set(updateData)
		.where(eq(schema.vaccineInventory.id, id))
		.returning();
	return result;
}

export async function updateManyVaccineInventorys(ids: string[], data: UpdateVaccineInventoryInput) {
	const updateData = { ...data };
	updateData.updatedAt = new Date();
	return await db
		.update(schema.vaccineInventory)
		.set(updateData)
		.where(inArray(schema.vaccineInventory.id, ids))
		.returning();
}

export async function deleteVaccineInventory(id: string) {
	const [result] = await db.delete(schema.vaccineInventory).where(eq(schema.vaccineInventory.id, id)).returning();
	return result;
}
