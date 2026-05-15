import * as authSchema from "#@/schema/auth";
import * as clinicSchema from "#@/schema/clinic";
import * as typeEnums from "#@/schema/types"; // Import your enums file

export * from "#@/schema/types";
export * from "#@/seed/views";
export * from "./relations";

// Destructured individual exports for clean application-wide resolution
export const { account, session, twoFactor, user, verification } = authSchema;
export const {
	adverseEvent,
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
	medicationDispense,
	notification,
	patient,
	patientBill,
	payment,
	prescribedItem,
	prescription,
	prescriptionLog,
	rating,
	reminder,
	service,
	staff,
	userQuota,
	vaccineInventory,
	vaccineSchedule,
	vitalSign,
	whoGrowthStandard,
	workingDay,
	actionTypeEnum,
	appointmentStatusEnum,
	availabilityStatusEnum,
	bloodGroupEnum,
	breastEnum,
	doctorTypeEnum,
	drugRouteEnum,
	feedingTypeEnum,
	frequencyEnum,
	genderEnum,
	immunizationStatusEnum,
	labTestStatusEnum,
	maritalStatusEnum,
	measurementTypeEnum,
	notificationPriorityEnum,
	notificationStatusEnum,
	nutritionalStatusEnum,
	paymentMethodEnum,
	paymentStatusEnum,
	prescriptionStatusEnum,
	reminderMethodEnum,
	reminderStatusEnum,
	roleEnum,
	severityEnum,
	statusEnum,
	weekdayEnum,
} = clinicSchema;

// Spread enums directly into the migration dictionary context
export const schema = {
	...authSchema,
	...clinicSchema,
	...typeEnums, // Directly includes enums like severityEnum so Drizzle tracks dependencies
};
