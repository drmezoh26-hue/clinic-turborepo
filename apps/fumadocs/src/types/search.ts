// types/pediatric-chat.ts
export interface PediatricContext {
  patientAge?: number; // in months
  patientAgeUnit?: "months" | "years";
  patientGender?: "male" | "female" | "other";
  isUrgent?: boolean;
  symptoms?: string[];
  allergies?: string[];
  existingConditions?: string[];
}

export interface PediatricSearchResult {
  title: string;
  content: string;
  source:
    | "vaccine-schedule"
    | "growth-chart"
    | "medication"
    | "symptom-checker"
    | "general";
  clinicalConfidence: "high" | "medium" | "low";
  disclaimer: string;
  ageSpecific?: boolean;
  emergencyWarning?: boolean;
}

export interface SafetyCheck {
  requiresMedicalAttention: boolean;
  urgencyLevel: "routine" | "soon" | "urgent" | "emergency";
  recommendation: string;
  redFlags: string[];
}
