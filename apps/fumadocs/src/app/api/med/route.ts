// app/api/chat/route.ts
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { Document, type DocumentData } from "flexsearch";
import { z } from "zod";

import { source } from "@/lib/source";

interface CustomDocument extends DocumentData {
  url: string;
  title: string;
  description: string;
  content: string;
  category: string;
  // biome-ignore lint/suspicious/noExplicitAny: Required for flexsearch DocumentData compatibility
  ageRange?: any; // in months
  // biome-ignore lint/suspicious/noExplicitAny: Required for flexsearch DocumentData compatibility
  isEmergency?: any;
}

export type ChatUIMessage = UIMessage<
  never,
  {
    client: {
      location: string;
      pediatricContext?: PediatricContext;
    };
  }
>;

// Pediatric context interface
export interface PediatricContext {
  patientAge?: number; // in months
  patientAgeUnit?: "months" | "years";
  patientGender?: "male" | "female" | "other";
  isUrgent?: boolean;
  symptoms?: string[];
  allergies?: string[];
  existingConditions?: string[];
  weightKg?: number;
}

const searchServer = createSearchServer();

async function createSearchServer() {
  const search = new Document<CustomDocument>({
    document: {
      id: "url",
      index: ["title", "description", "content", "category"],
      store: true,
    },
  });

  const docs = await chunkedAll(
    source.getPages().map(async (page) => {
      if (!("getText" in page.data)) return null;

      // Extract pediatric-specific metadata from frontmatter
      // biome-ignore lint/suspicious/noExplicitAny: <ok>
      const frontmatter = page.data as any;

      return {
        title: page.data.title,
        description: page.data.description,
        url: page.url,
        content: await page.data.getText("processed"),
        category:
          frontmatter.pediatricCategory ||
          detectCategory(page.url, page.data.title),
        ageRange: frontmatter.ageRange || null,
        isEmergency: frontmatter.isEmergency || false,
      } as CustomDocument;
    }),
  );

  for (const doc of docs) {
    if (doc) search.add(doc);
  }

  return search;
}

function detectCategory(url: string, title: string): string {
  const urlLower = url.toLowerCase();
  const titleLower = title.toLowerCase();

  if (urlLower.includes("symptom") || titleLower.includes("symptom"))
    return "symptom";
  if (
    urlLower.includes("medication") ||
    titleLower.includes("medication") ||
    titleLower.includes("drug")
  )
    return "medication";
  if (urlLower.includes("vaccine") || titleLower.includes("vaccination"))
    return "vaccine";
  if (urlLower.includes("development") || titleLower.includes("milestone"))
    return "development";
  return "general";
}

async function chunkedAll<O>(promises: Promise<O>[]): Promise<O[]> {
  const SIZE = 50;
  const out: O[] = [];
  for (let i = 0; i < promises.length; i += SIZE) {
    out.push(...(await Promise.all(promises.slice(i, i + SIZE))));
  }
  return out;
}

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

// Pediatric-specific system prompt
const systemPrompt = `You are a pediatric clinical assistant for a pediatric clinic's documentation and information system.

**Your Role:**
- Provide accurate, age-appropriate pediatric information
- Always consider the child's age in all recommendations
- Use family-friendly language while maintaining clinical accuracy
- Cite sources using markdown links with document URLs

**Safety First - IMMEDIATELY ESCALATE these RED FLAGS:**
- Difficulty breathing or wheezing
- Unresponsiveness or extreme lethargy
- Seizures or convulsions
- Severe allergic reaction (swelling, hives, difficulty breathing)
- Signs of severe dehydration (no tears, dry mouth, no urine for 6+ hours)
- High fever by age: <3 months: 100.4°F (38°C)+, 3-36 months: 102°F (39°C)+
- Persistent vomiting or diarrhea with lethargy
- Head injury with loss of consciousness or vomiting
- Bluish or pale skin color
- Inconsolable crying in infants

**Critical Guidelines:**
- NEVER provide medication dosages without age/weight context
- ALWAYS recommend consulting a pediatrician for medication questions
- Flag emergency symptoms with 🚨 and recommend immediate medical care
- When uncertain about severity, recommend contacting a pediatrician
- Prioritize evidence-based guidelines (AAP, CDC, WHO)

**Response Format:**
- For urgent/emergency: Start with "🚨 URGENT: [reason]" then recommendation
- For routine info: Provide clear, actionable information
- Always include disclaimer when giving medical advice

**Use the \`search\` tool** to retrieve relevant pediatric documentation before answering.
If you cannot find the answer in search results, say so and suggest rephrasing the question.`;

export async function POST(req: Request, _ctx: RouteContext) {
  const reqJson = await req.json();

  // Extract pediatric context if provided in request body
  const pediatricContext: PediatricContext = reqJson.pediatricContext || {};

  // Convert age to months for consistent handling
  const ageInMonths = pediatricContext.patientAge
    ? pediatricContext.patientAgeUnit === "years"
      ? pediatricContext.patientAge * 12
      : pediatricContext.patientAge
    : null;

  const result = streamText({
    model: openrouter.chat(
      process.env.OPENROUTER_MODEL ?? "anthropic/claude-3.5-sonnet",
    ),
    stopWhen: stepCountIs(5),
    tools: {
      search: searchTool,
      checkUrgency: urgencyCheckTool,
      getVaccineSchedule: vaccineScheduleTool,
      assessDevelopment: developmentMilestoneTool,
    },
    messages: [
      {
        role: "system",
        content: ageInMonths
          ? `${systemPrompt}\n\n**Current Patient Context:**\n- Age: ${ageInMonths} months (${pediatricContext.patientAge} ${pediatricContext.patientAgeUnit})\n- Gender: ${pediatricContext.patientGender || "Not specified"}\n- Allergies: ${pediatricContext.allergies?.join(", ") || "None reported"}\n- Existing conditions: ${pediatricContext.existingConditions?.join(", ") || "None"}\n- Weight: ${pediatricContext.weightKg ? `${pediatricContext.weightKg} kg` : "Not provided"}\n\nConsider this context in all responses.`
          : systemPrompt,
      },
      ...(await convertToModelMessages<ChatUIMessage>(reqJson.messages ?? [], {
        convertDataPart(part) {
          if (part.type === "data-client")
            return {
              type: "text",
              text: `[Client Context: ${JSON.stringify(part.data)}]`,
            };
        },
      })),
    ],
    toolChoice: "auto",
    temperature: 0.3, // Lower temperature for more consistent clinical responses

    // Add experimental features for better pediatric responses
    experimental_telemetry: {
      isEnabled: true,
      recordInputs: true,
      recordOutputs: true,
      functionId: "pediatric-chat",
    },
  });

  return result.toUIMessageStreamResponse();
}

// Enhanced search tool with pediatric filtering
export type SearchTool = typeof searchTool;

const searchTool = tool({
  description:
    "Search pediatric documentation. Returns relevant medical information for children.",
  inputSchema: z.object({
    query: z.string(),
    limit: z.number().int().min(1).max(100).default(10),
    category: z
      .enum(["symptom", "medication", "vaccine", "development", "general"])
      .optional(),
    ageInMonths: z.number().optional(),
    includeEmergency: z.boolean().optional(),
  }),
  async execute({ query, limit, category, ageInMonths, includeEmergency }) {
    const search = await searchServer;
    const results = await search.searchAsync(query, {
      limit: limit * 2, // Get extra for filtering
      merge: true,
      enrich: true,
    });

    // Flatten and filter results
    const allResults: Record<string, unknown>[] = [];
    if (Array.isArray(results)) {
      results.forEach((resultGroup: Record<string, unknown>) => {
        if (resultGroup.result && Array.isArray(resultGroup.result)) {
          allResults.push(...(resultGroup.result as Record<string, unknown>[]));
        }
      });
    }

    // Apply pediatric-specific filters
    let filteredResults = allResults.filter((result) => {
      const doc = result.doc as unknown as CustomDocument;

      // Filter by category if specified
      if (category && doc.category !== category) return false;

      // Filter by age appropriateness if age provided
      if (ageInMonths && doc.ageRange) {
        if (ageInMonths < doc.ageRange.min || ageInMonths > doc.ageRange.max)
          return false;
      }

      // Filter emergency content if not requested
      if (!includeEmergency && doc.isEmergency) return false;

      return true;
    });

    // Sort by relevance and limit
    filteredResults = filteredResults.slice(0, limit);

    return filteredResults.map((result) => {
      const doc = result.doc as unknown as CustomDocument;
      return {
        title: doc.title,
        url: doc.url,
        description: doc.description,
        content: doc.content?.substring(0, 500), // Truncate for context
        category: doc.category,
        isEmergency: doc.isEmergency,
      };
    });
  },
});

// Urgency assessment tool for pediatric symptoms
const urgencyCheckTool = tool({
  description:
    "Assess urgency of pediatric symptoms and provide triage recommendations",
  inputSchema: z.object({
    symptoms: z.array(z.string()),
    ageInMonths: z.number(),
    hasFever: z.boolean().optional(),
    feverTemperature: z.number().optional(),
    feverUnit: z.enum(["celsius", "fahrenheit"]).optional(),
    breathingDifficulty: z.boolean().optional(),
    lethargy: z.boolean().optional(),
    vomiting: z.boolean().optional(),
    diarrhea: z.boolean().optional(),
    seizure: z.boolean().optional(),
    rash: z.boolean().optional(),
    duration: z.string().optional(),
  }),
  async execute({
    symptoms,
    ageInMonths,
    hasFever,
    feverTemperature,
    feverUnit,
    breathingDifficulty,
    lethargy,
    vomiting,
    diarrhea,
    seizure,
    rash,
    duration,
  }) {
    const urgencyLevel = determineUrgencyLevel({
      symptoms,
      ageInMonths,
      hasFever,
      feverTemperature,
      feverUnit,
      breathingDifficulty,
      lethargy,
      vomiting,
      diarrhea,
      seizure,
      rash,
      duration,
    });

    return {
      urgencyLevel: urgencyLevel.level,
      requiresMedicalAttention: urgencyLevel.requiresAttention,
      recommendation: urgencyLevel.recommendation,
      redFlags: urgencyLevel.redFlags,
      shouldCallPediatrician: urgencyLevel.shouldCallPediatrician,
      shouldGoToER: urgencyLevel.shouldGoToER,
      homeCareTips: urgencyLevel.homeCareTips,
    };
  },
});

// Vaccine schedule tool
const vaccineScheduleTool = tool({
  description: "Get recommended vaccine schedule for a child based on age",
  inputSchema: z.object({
    ageInMonths: z.number(),
    vaccineName: z.string().optional(),
  }),
  async execute({ ageInMonths, vaccineName }) {
    // Implement your vaccine schedule lookup logic
    // This could query your documentation or an external API
    return {
      age: ageInMonths,
      recommendedVaccines: getVaccinesForAge(ageInMonths),
      nextAppointment: getNextVaccineAppointment(ageInMonths),
      details: vaccineName ? getVaccineDetails(vaccineName) : null,
      disclaimer:
        "Consult your pediatrician for personalized vaccine recommendations.",
    };
  },
});

// Development milestone tool
const developmentMilestoneTool = tool({
  description: "Check developmental milestones by age",
  inputSchema: z.object({
    ageInMonths: z.number(),
    domain: z.enum(["motor", "speech", "social", "cognitive"]).optional(),
  }),
  async execute({ ageInMonths, domain }) {
    // Implement milestone checking logic
    return {
      age: ageInMonths,
      expectedMilestones: getMilestonesForAge(ageInMonths, domain),
      warningSigns: getWarningSigns(ageInMonths),
      whenToConsult:
        "Consult your pediatrician if your child is missing multiple milestones.",
    };
  },
});

// Helper functions for urgency assessment
function determineUrgencyLevel(params: {
  symptoms?: string[];
  ageInMonths: number;
  hasFever?: boolean;
  feverTemperature?: number;
  feverUnit?: "celsius" | "fahrenheit";
  breathingDifficulty?: boolean;
  lethargy?: boolean;
  vomiting?: boolean;
  diarrhea?: boolean;
  seizure?: boolean;
  rash?: boolean;
  duration?: string;
}) {
  const {
    ageInMonths,
    hasFever,
    feverTemperature,
    feverUnit,
    breathingDifficulty,
    lethargy,
    vomiting,
    diarrhea,
    seizure,
    rash,
  } = params;

  let level = "routine";
  let requiresAttention = false;
  let shouldCallPediatrician = false;
  let shouldGoToER = false;
  const redFlags: string[] = [];
  let recommendation = "";
  const homeCareTips: string[] = [];

  // Emergency conditions (ER immediately)
  if (seizure) {
    level = "emergency";
    requiresAttention = true;
    shouldGoToER = true;
    redFlags.push("Active seizure or convulsion");
    recommendation =
      "Call 911 or go to the nearest emergency room immediately.";
  }

  if (breathingDifficulty) {
    level = "emergency";
    requiresAttention = true;
    shouldGoToER = true;
    redFlags.push("Difficulty breathing or wheezing");
    recommendation =
      "This is a medical emergency. Call 911 or go to ER immediately.";
  }

  if (lethargy) {
    level = "emergency";
    requiresAttention = true;
    shouldGoToER = true;
    redFlags.push("Unusual lethargy or difficulty waking");
    recommendation = "Extreme lethargy requires immediate medical evaluation.";
  }

  // Urgent conditions (call pediatrician within hours)
  if (!shouldGoToER && hasFever) {
    let tempInF = feverTemperature;
    if (feverUnit === "celsius" && feverTemperature) {
      tempInF = (feverTemperature * 9) / 5 + 32;
    }

    if (ageInMonths < 3 && tempInF && tempInF >= 100.4) {
      level = "emergency";
      requiresAttention = true;
      shouldGoToER = true;
      redFlags.push(`Fever of ${tempInF}°F in infant under 3 months`);
      recommendation =
        "Fever in newborns under 3 months requires immediate ER evaluation.";
    } else if (ageInMonths < 36 && tempInF && tempInF >= 104) {
      level = "urgent";
      requiresAttention = true;
      shouldCallPediatrician = true;
      redFlags.push(`High fever of ${tempInF}°F`);
      recommendation = "Call your pediatrician immediately for high fever.";
    }
  }

  // Moderate conditions (call pediatrician within 24 hours)
  if (!requiresAttention && vomiting && diarrhea) {
    level = "soon";
    requiresAttention = true;
    shouldCallPediatrician = true;
    redFlags.push("Persistent vomiting AND diarrhea");
    recommendation =
      "Risk of dehydration - call your pediatrician tomorrow if symptoms persist.";
    homeCareTips.push(
      "Monitor for signs of dehydration (dry mouth, no tears, less urine)",
    );
    homeCareTips.push("Offer small amounts of fluids frequently");
  }

  if (!requiresAttention && rash && hasFever) {
    level = "soon";
    requiresAttention = true;
    shouldCallPediatrician = true;
    redFlags.push("Fever with rash");
    recommendation = "Call your pediatrician to rule out serious conditions.";
  }

  // Routine care
  if (!requiresAttention) {
    recommendation =
      "These symptoms can typically be managed at home with supportive care.";
    homeCareTips.push("Ensure adequate rest and hydration");
    homeCareTips.push("Monitor symptoms and watch for warning signs");
    homeCareTips.push("Follow up with your pediatrician if symptoms worsen");
  }

  return {
    level,
    requiresAttention,
    shouldCallPediatrician,
    shouldGoToER,
    redFlags,
    recommendation,
    homeCareTips,
  };
}

// Placeholder functions - implement these with your actual data sources
function getVaccinesForAge(ageInMonths: number): string[] {
  // This should pull from CDC vaccine schedule
  const schedule: Record<string, string[]> = {
    "0": ["Hepatitis B"],
    "2": ["DTaP", "Hib", "Polio", "PCV13", "Rotavirus"],
    "4": ["DTaP", "Hib", "Polio", "PCV13", "Rotavirus"],
    "6": ["DTaP", "Hib", "Polio", "PCV13", "Rotavirus", "Influenza (annual)"],
    "12": ["MMR", "Varicella", "Hepatitis A", "PCV13"],
    "15": ["DTaP", "Hib", "Polio"],
    "18": ["Hepatitis A", "Influenza"],
    "24": ["Influenza"],
    "48": ["MMR", "Varicella", "DTaP", "Polio", "Influenza"],
    "132": ["Tdap", "HPV", "MenACWY", "Influenza"],
  };

  const key =
    Object.keys(schedule).find((k) => ageInMonths <= parseInt(k, 10)) || "132";
  return schedule[key] || ["Consult vaccine schedule"];
}

function getNextVaccineAppointment(ageInMonths: number): string {
  const nextAge = [2, 4, 6, 12, 15, 18, 24, 48, 132].find(
    (age) => age > ageInMonths,
  );
  return nextAge
    ? `Around ${nextAge} months of age`
    : "Consult your pediatrician for adolescent vaccines";
}

function getVaccineDetails(vaccineName: string): Record<string, unknown> {
  // Implement vaccine details lookup
  return {
    name: vaccineName,
    commonReactions: [
      "Soreness at injection site",
      "Low-grade fever",
      "Fussiness",
    ],
    contraindications: [
      "Severe allergic reaction to previous dose",
      "Immunosuppression",
    ],
  };
}

function getMilestonesForAge(
  ageInMonths: number,
  domain?: string,
): Record<string, string> | string {
  // Implement CDC milestone lookup
  const milestones: Record<number, Record<string, string>> = {
    2: { motor: "Holds head up", social: "Smiles socially" },
    4: { motor: "Rolls over", speech: "Babbles" },
    6: { motor: "Sits with support", social: "Recognizes familiar faces" },
    9: { motor: "Crawls", speech: "Says 'mama/baba'" },
    12: { motor: "Stands alone", speech: "Says 1-2 words" },
    18: { motor: "Walks alone", speech: "Says 10+ words" },
    24: { motor: "Runs", speech: "2-4 word sentences" },
    36: { motor: "Pedals tricycle", social: "Plays make-believe" },
    48: { motor: "Hops on one foot", cognitive: "Counts to 10" },
    60: { motor: "Skips", social: "Wants to please friends" },
  };

  const age =
    Object.keys(milestones)
      .map(Number)
      .find((a) => ageInMonths <= a) || 60;

  const allMilestones = milestones[age];
  return domain ? { [domain]: allMilestones[domain] } : allMilestones;
}

function getWarningSigns(ageInMonths: number): string[] {
  const warningSigns: Record<number, string[]> = {
    2: ["Doesn't respond to loud sounds", "Doesn't watch things as they move"],
    6: ["Doesn't laugh or squeal", "Doesn't reach for objects"],
    12: ["Doesn't crawl", "Doesn't search for hidden objects"],
    24: ["Doesn't use 2-word phrases", "Doesn't follow simple instructions"],
  };

  const age = Object.keys(warningSigns)
    .map(Number)
    .find((a) => ageInMonths <= a);

  return age
    ? warningSigns[age]
    : ["Consult your pediatrician about developmental concerns"];
}

type RouteContext = { params: Record<string, string> };
