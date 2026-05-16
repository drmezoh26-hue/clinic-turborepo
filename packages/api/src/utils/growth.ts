import { db } from "@clinic/db";
import type { Gender, MeasurementType } from "@clinic/db/schema/types";

// Helper functions
export function calculateAgeInMonths(birthDate: Date, date: Date): number {
	const months = (date.getFullYear() - birthDate.getFullYear()) * 12;
	return months + (date.getMonth() - birthDate.getMonth());
}

export function calculateAgeInDays(dateOfBirth: Date | number): number {
	const birthDate = dateOfBirth instanceof Date ? dateOfBirth : new Date(dateOfBirth);
	const today = new Date();
	const diffTime = Math.abs(today.getTime() - birthDate.getTime());
	return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

export async function getWHOStandard(ageDays: number, gender: Gender, type: MeasurementType) {
	return await db.query.whoGrowthStandard.findFirst({
		where: { ageDays, gender, measurementType: type }
	});
}

export function calculateZScore(value: number, m: number, l: number, s: number): number {
	if (l === 0) {
		return Math.log(value / m) / s;
	}
	return ((value / m) ** l - 1) / (l * s);
}

export type GrowthRecordMeasurement = {
	weight?: number | null;
	height?: number | null;
	bmi?: number | null;
	headCircumference?: number | null;
	weightForAgeZ?: number | null;
	heightForAgeZ?: number | null;
	bmiForAgeZ?: number | null;
};

export function getMeasurementValue(record: GrowthRecordMeasurement, type: string): number | null {
	switch (type) {
		case "WEIGHT":
			return record.weight ?? null;
		case "HEIGHT":
			return record.height ?? null;
		case "BMI":
			return record.bmi ?? null;
		case "HEAD_CIRCUMFERENCE":
			return record.headCircumference ?? null;
		default:
			return null;
	}
}

export function getZScoreValue(record: GrowthRecordMeasurement, type: string): number | null {
	switch (type) {
		case "WEIGHT":
			return record.weightForAgeZ ?? null;
		case "HEIGHT":
			return record.heightForAgeZ ?? null;
		case "BMI":
			return record.bmiForAgeZ ?? null;
		default:
			return null;
	}
}

export function getAge(dateOfBirth: string): string {
	const today = new Date();
	const birthDate = new Date(dateOfBirth);
	let ageMonths = (today.getFullYear() - birthDate.getFullYear()) * 12;
	ageMonths += today.getMonth() - birthDate.getMonth();
	if (today.getDate() < birthDate.getDate()) {
		ageMonths--;
	}

	if (ageMonths < 24) {
		return `${ageMonths} months`;
	}
	const years = Math.floor(ageMonths / 12);
	return `${years} years`;
}

export const calculateBMI = (weight: number, height: number) => {
	const heightInMeters = height / 100;

	const bmi = weight / (heightInMeters * heightInMeters);

	let status: string;
	let colorCode: string;

	if (bmi < 18.5) {
		status = "Underweight";
		colorCode = "#1E90FF";
	} else if (bmi >= 18.5 && bmi <= 24.9) {
		status = "Normal";
		colorCode = "#1E90FF";
	} else if (bmi >= 25 && bmi <= 29.9) {
		status = "Overweight";
		colorCode = "#FF9800";
	} else {
		status = "Obesity";
		colorCode = "#FF5722";
	}

	return {
		bmi: Number.parseFloat(bmi.toFixed(2)),
		status,
		colorCode
	};
};

export interface AgeDetails {
	days: number;
	months: number;
	years: number;
}

export type AgeOutputFormat = "number" | "string" | "object";

/**
 * Calculates age from a date of birth with flexible output formats.
 *
 * @param dateOfBirth - The birth date as a Date object or ISO string.
 * @param format - 'number' (default, returns total years), 'string' (e.g., "25y 4m"), or 'object' ({years, months, days}).
 */
export const calculateAge = (
	dateOfBirth: string | Date,
	format: AgeOutputFormat = "number"
): number | string | AgeDetails => {
	const birth = new Date(dateOfBirth);
	const today = new Date();

	// Guard clause for invalid dates
	if (Number.isNaN(birth.getTime())) {
		throw new Error("Invalid date provided to calculateAge");
	}

	let years = today.getFullYear() - birth.getFullYear();
	let months = today.getMonth() - birth.getMonth();
	let days = today.getDate() - birth.getDate();

	// Handle day overflow
	if (days < 0) {
		months--;
		// Get total days in the previous month
		const previousMonth = new Date(today.getFullYear(), today.getMonth(), 0);
		days += previousMonth.getDate();
	}

	// Handle month overflow
	if (months < 0) {
		years--;
		months += 12;
	}

	// Return based on requested format
	switch (format) {
		case "object":
			return { years, months, days };

		case "string":
			if (years > 0) {
				return `${years}y ${months}m`;
			}
			if (months > 0) {
				return `${months}m ${days}d`;
			}
			return `${days}d`;

		default:
			return years;
	}
};
