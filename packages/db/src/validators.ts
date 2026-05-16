import { createInsertSchema, createSelectSchema, createUpdateSchema } from "drizzle-orm/zod";
import z from "zod";

import {
	account,
	appointment,
	clinic,
	clinicMember,
	clinicSetting,
	configStore,
	developmentalCheck,
	developmentalMilestones,
	diagnosis,
	doctor,
	doseGuideline,
	drug,
	feedingLog,
	file,
	fileUpload,
	folder,
	growthRecord,
	guardian,
	immunization,
	invite,
	labTest,
	medicalRecord,
	notification,
	patient,
	patientBill,
	payment,
	prescribedItem,
	prescription,
	rating,
	reminder,
	service,
	session,
	staff,
	twoFactor,
	user,
	userQuota,
	vaccineSchedule,
	verification,
	vitalSign,
	whoGrowthStandard,
	workingDay
} from "./schema";

export const UserCreateSchema = createInsertSchema(user);
export const UserUpdateSchema = createUpdateSchema(user);
export const UserSchema = createSelectSchema(user);
export const UserQuotaCreateSchema = createInsertSchema(userQuota);
export const UserQuotaUpdateSchema = createUpdateSchema(userQuota);
export const UserQuotaSchema = createSelectSchema(userQuota);
export const SessionCreateSchema = createInsertSchema(session);
export const SessionUpdateSchema = createUpdateSchema(session);
export const SessionSchema = createSelectSchema(session);
export const AccountCreateSchema = createInsertSchema(account);
export const AccountUpdateSchema = createUpdateSchema(account);
export const AccountSchema = createSelectSchema(account);
export const VerificationCreateSchema = createInsertSchema(verification);
export const VerificationUpdateSchema = createUpdateSchema(verification);
export const VerificationSchema = createSelectSchema(verification);
export const TwoFactorCreateSchema = createInsertSchema(twoFactor);
export const TwoFactorUpdateSchema = createUpdateSchema(twoFactor);
export const TwoFactorSchema = createSelectSchema(twoFactor);
export const FoldersCreateSchema = createInsertSchema(folder);
export const FoldersUpdateSchema = createUpdateSchema(folder);
export const FoldersSchema = createSelectSchema(folder);
export const FilesCreateSchema = createInsertSchema(file);
export const FilesUpdateSchema = createUpdateSchema(file);
export const FilesSchema = createSelectSchema(file);
export const ConfigStoreCreateSchema = createInsertSchema(configStore);
export const ConfigStoreUpdateSchema = createUpdateSchema(configStore);
export const ConfigStoreSchema = createSelectSchema(configStore);
export const InvitesCreateSchema = createInsertSchema(invite);
export const InvitesUpdateSchema = createUpdateSchema(invite);
export const InvitesSchema = createSelectSchema(invite);
export const ClinicsCreateSchema = createInsertSchema(clinic);
export const ClinicsUpdateSchema = createUpdateSchema(clinic);
export const ClinicsSchema = createSelectSchema(clinic);
export const ClinicMembersCreateSchema = createInsertSchema(clinicMember);
export const ClinicMembersUpdateSchema = createUpdateSchema(clinicMember);
export const ClinicMembersSchema = createSelectSchema(clinicMember);
export const DoctorCreateSchema = createInsertSchema(doctor);
export const DoctorUpdateSchema = createUpdateSchema(doctor);
export const DoctorSchema = createSelectSchema(doctor);
export const WorkingDaysCreateSchema = createInsertSchema(workingDay);
export const WorkingDaysUpdateSchema = createUpdateSchema(workingDay);
export const WorkingDaysSchema = createSelectSchema(workingDay);
export const StaffCreateSchema = createInsertSchema(staff);
export const StaffUpdateSchema = createUpdateSchema(staff);
export const StaffSchema = createSelectSchema(staff);
export const PatientCreateSchema = createInsertSchema(patient);
export const PatientUpdateSchema = createUpdateSchema(patient);
export const PatientSchema = createSelectSchema(patient);
export const AppointmentCreateSchema = createInsertSchema(appointment);
export const AppointmentUpdateSchema = createUpdateSchema(appointment);
export const AppointmentSchema = createSelectSchema(appointment);
export const MedicalRecordCreateSchema = createInsertSchema(medicalRecord);
export const MedicalRecordUpdateSchema = createUpdateSchema(medicalRecord);
export const MedicalRecordSchema = createSelectSchema(medicalRecord);
export const DiagnosisCreateSchema = createInsertSchema(diagnosis);
export const DiagnosisUpdateSchema = createUpdateSchema(diagnosis);
export const DiagnosisSchema = createSelectSchema(diagnosis);
export const VitalSignCreateSchema = createInsertSchema(vitalSign);
export const VitalSignUpdateSchema = createUpdateSchema(vitalSign);
export const VitalSignSchema = createSelectSchema(vitalSign);
export const GrowthRecordCreateSchema = createInsertSchema(growthRecord);
export const GrowthRecordUpdateSchema = createUpdateSchema(growthRecord);
export const GrowthRecordSchema = createSelectSchema(growthRecord);
export const ImmunizationCreateSchema = createInsertSchema(immunization);
export const ImmunizationUpdateSchema = createUpdateSchema(immunization);
export const ImmunizationSchema = createSelectSchema(immunization);
export const ServiceCreateSchema = createInsertSchema(service);
export const ServiceUpdateSchema = createUpdateSchema(service);
export const ServiceSchema = createSelectSchema(service);
export const LabTestCreateSchema = createInsertSchema(labTest);
export const LabTestUpdateSchema = createUpdateSchema(labTest);
export const LabTestSchema = createSelectSchema(labTest);
export const PaymentCreateSchema = createInsertSchema(payment);
export const PaymentUpdateSchema = createUpdateSchema(payment);
export const PaymentSchema = createSelectSchema(payment);
export const PatientBillCreateSchema = createInsertSchema(patientBill);
export const PatientBillUpdateSchema = createUpdateSchema(patientBill);
export const PatientBillSchema = createSelectSchema(patientBill);
export const ReminderCreateSchema = createInsertSchema(reminder);
export const ReminderUpdateSchema = createUpdateSchema(reminder);
export const ReminderSchema = createSelectSchema(reminder);
export const ClinicSettingCreateSchema = createInsertSchema(clinicSetting);
export const ClinicSettingUpdateSchema = createUpdateSchema(clinicSetting);
export const ClinicSettingSchema = createSelectSchema(clinicSetting);
export const PrescriptionCreateSchema = createInsertSchema(prescription);
export const PrescriptionUpdateSchema = createUpdateSchema(prescription);
export const PrescriptionSchema = createSelectSchema(prescription);
export const WhoGrowthStandardCreateSchema = createInsertSchema(whoGrowthStandard);
export const WhoGrowthStandardUpdateSchema = createUpdateSchema(whoGrowthStandard);
export const WhoGrowthStandardSchema = createSelectSchema(whoGrowthStandard);
export const RatingCreateSchema = createInsertSchema(rating);
export const RatingUpdateSchema = createUpdateSchema(rating);
export const RatingSchema = createSelectSchema(rating);
export const DrugCreateSchema = createInsertSchema(drug);
export const DrugUpdateSchema = createUpdateSchema(drug);
export const DrugSchema = createSelectSchema(drug);
export const DoseGuidelineCreateSchema = createInsertSchema(doseGuideline);
export const DoseGuidelineUpdateSchema = createUpdateSchema(doseGuideline);
export const DoseGuidelineSchema = createSelectSchema(doseGuideline);
export const PrescribedItemCreateSchema = createInsertSchema(prescribedItem);
export const PrescribedItemUpdateSchema = createUpdateSchema(prescribedItem);
export const PrescribedItemSchema = createSelectSchema(prescribedItem);
export const FileUploadCreateSchema = createInsertSchema(fileUpload);
export const FileUploadUpdateSchema = createUpdateSchema(fileUpload);
export const FileUploadSchema = createSelectSchema(fileUpload);
export const GuardianCreateSchema = createInsertSchema(guardian);
export const GuardianUpdateSchema = createUpdateSchema(guardian);
export const GuardianSchema = createSelectSchema(guardian);
export const FeedingLogCreateSchema = createInsertSchema(feedingLog);
export const FeedingLogUpdateSchema = createUpdateSchema(feedingLog);
export const FeedingLogSchema = createSelectSchema(feedingLog);
export const DevelopmentalMilestonesCreateSchema = createInsertSchema(developmentalMilestones);
export const DevelopmentalMilestonesUpdateSchema = createUpdateSchema(developmentalMilestones);
export const DevelopmentalMilestonesSchema = createSelectSchema(developmentalMilestones);
export const DevelopmentalChecksCreateSchema = createInsertSchema(developmentalCheck);
export const DevelopmentalChecksUpdateSchema = createUpdateSchema(developmentalCheck);
export const DevelopmentalChecksSchema = createSelectSchema(developmentalCheck);
export const VaccineScheduleCreateSchema = createInsertSchema(vaccineSchedule);
export const VaccineScheduleUpdateSchema = createUpdateSchema(vaccineSchedule);
export const VaccineScheduleSchema = createSelectSchema(vaccineSchedule);
export const NotificationsSchema = createSelectSchema(notification);
export const NotificationCreateSchema = createInsertSchema(notification);
export const NotificationUpdateSchema = createUpdateSchema(notification);
export type User = typeof UserSchema;
export type UserQuota = typeof UserQuotaSchema;
export type Session = typeof SessionSchema;
export type Account = typeof AccountSchema;
export type Verification = typeof VerificationSchema;
export type TwoFactor = typeof TwoFactorSchema;
export type ConfigStore = typeof ConfigStoreSchema;
export type Doctor = typeof DoctorSchema;
export type Staff = typeof StaffSchema;
export type Patient = typeof PatientSchema;
export type Appointment = typeof AppointmentSchema;
export type MedicalRecord = typeof MedicalRecordSchema;
export type Diagnosis = typeof DiagnosisSchema;
export type VitalSign = typeof VitalSignSchema;
export type GrowthRecord = typeof GrowthRecordSchema;
export type Immunization = typeof ImmunizationSchema;
export type Service = typeof ServiceSchema;
export type LabTest = typeof LabTestSchema;
export type Payment = typeof PaymentSchema;
export type PatientBill = typeof PatientBillSchema;
export type Reminder = typeof ReminderSchema;
export type ClinicSetting = typeof ClinicSettingSchema;
export type Prescription = typeof PrescriptionSchema;
export type WhoGrowthStandard = typeof WhoGrowthStandardSchema;
export type Rating = typeof RatingSchema;
export type Drug = typeof DrugSchema;
export type DoseGuideline = typeof DoseGuidelineSchema;
export type PrescribedItem = typeof PrescribedItemSchema;
export type FileUpload = typeof FileUploadSchema;
export type Guardian = typeof GuardianSchema;
export type FeedingLog = typeof FeedingLogSchema;
export type DevelopmentalMilestones = typeof DevelopmentalMilestonesSchema;
export type VaccineSchedule = typeof VaccineScheduleSchema;
export const TodoSchema = z.object({
	id: z.number().int().min(1),
	name: z.string()
});
