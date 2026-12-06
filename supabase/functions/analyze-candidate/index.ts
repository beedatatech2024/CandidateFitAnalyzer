const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const FAIRNESS_RULE = `FAIRNESS RULE (highest priority): Ignore and never use name, gender, age, race, religion, nationality, marital status, photo or any other protected attribute. Evaluate ONLY skills, experience, education, and achievements.`;

interface RequirementItem {
  requirement: string;
  priority: "must-have" | "nice-to-have";
  status: "met" | "partial" | "not_met";
  evidence: string;
  source: "resume" | "linkedin" | "both" | "none";
}

interface AnalysisPayload {
  overall_match_percent: number;
  resume_match_percent: number;
  linkedin_match_percent: number | null;
  category_scores: {
    required_skills: number;
    preferred_skills: number;
    years_of_experience: number;
    education_certifications: number;
    domain_industry_experience: number;
  };
  requirements_breakdown: RequirementItem[];
  matched_skills: string[];
  missing_skills: string[];
  inconsistencies: string[];
  red_flags: string[];
  recommendation: "Strong Fit" | "Good Fit" | "Borderline" | "Not a Fit";
  key_statistics: string[];
  summary: string;
  interview_questions: string[];
}

const SYSTEM_PROMPT = `You are an expert technical recruiter and hiring analyst. You compare a candidate's resume (and optional LinkedIn profile) against a job requirement and return a structured JSON evaluation.

${FAIRNESS_RULE}

SCORING GUIDANCE:
- Weight must-have requirements approximately 3x more than nice-to-have requirements when computing overall_match_percent.
- Compute resume_match_percent using the resume text only.
- Compute linkedin_match_percent using the LinkedIn text only; set it to null if no LinkedIn text was provided.
- Base all claims ONLY on evidence found in the supplied text. Do not guess. If something is not mentioned, mark it "not_met" with source "none".
- overall_match_percent must be a whole number 0-100.
- Recommendation thresholds: Strong Fit >= 80%, Good Fit 65-79%, Borderline 50-64%, Not a Fit < 50%. If any must-have requirement is not_met, lower the recommendation by one level from what the percentage alone would suggest.
- key_statistics: exactly 2 or 3 short, data-driven reasons, e.g. "Meets 9 of 11 must-have requirements (82%)" or "Has 3 years of Java experience vs. 7 years required".
- summary: 3-4 sentences.
- interview_questions: exactly 5 targeted questions probing the gaps you found.
- requirements_breakdown: include one entry per requirement found in the job requirement text, with priority assigned by whether the job lists it as required/must-have versus preferred/nice-to-have.
- matched_skills and missing_skills: concise skill names (1-4 words each).
- inconsistencies: job titles, dates, or employers that differ between resume and LinkedIn (empty array if no LinkedIn text or no differences).
- red_flags: unexplained employment gaps, very short tenures, etc. (empty array if none).

Return STRICT JSON only. No markdown, no code fences, no commentary before or after. The JSON must match this schema exactly:
{
  "overall_match_percent": number,
  "resume_match_percent": number,
  "linkedin_match_percent": number | null,
  "category_scores": { "required_skills": number, "preferred_skills": number, "years_of_experience": number, "education_certifications": number, "domain_industry_experience": number },
  "requirements_breakdown": [{ "requirement": string, "priority": "must-have" | "nice-to-have", "status": "met" | "partial" | "not_met", "evidence": string, "source": "resume" | "linkedin" | "both" | "none" }],
  "matched_skills": string[],
  "missing_skills": string[],
  "inconsistencies": string[],
  "red_flags": string[],
  "recommendation": "Strong Fit" | "Good Fit" | "Borderline" | "Not a Fit",
  "key_statistics": string[],
  "summary": string,
  "interview_questions": string[]
}`;

function clampScore(n: unknown): number {
  const num = typeof n === "number" ? n : parseFloat(String(n));
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function validatePayload(p: unknown): AnalysisPayload {
  const obj = p as Record<string, unknown>;
  if (!obj || typeof obj !== "object") throw new Error("Analysis returned an unexpected format.");

  const cat = (obj.category_scores ?? {}) as Record<string, unknown>;
  const breakdown = Array.isArray(obj.requirements_breakdown) ? obj.requirements_breakdown : [];
  const rec = String(obj.recommendation ?? "");
  if (!["Strong Fit", "Good Fit", "Borderline", "Not a Fit"].includes(rec)) {
    throw new Error("Analysis returned an invalid recommendation.");
  }

  const stringArray = (v: unknown): string[] =>
    Array.isArray(v) ? v.map((x) => String(x)).filter(Boolean) : [];

  const stats = stringArray(obj.key_statistics);
  if (stats.length < 2 || stats.length > 3) {
    throw new Error("Analysis returned the wrong number of key statistics.");
  }

  return {
    overall_match_percent: clampScore(obj.overall_match_percent),
    resume_match_percent: clampScore(obj.resume_match_percent),
    linkedin_match_percent:
      obj.linkedin_match_percent === null || obj.linkedin_match_percent === undefined
        ? null
        : clampScore(obj.linkedin_match_percent),
    category_scores: {
      required_skills: clampScore(cat.required_skills),
      preferred_skills: clampScore(cat.preferred_skills),
      years_of_experience: clampScore(cat.years_of_experience),
      education_certifications: clampScore(cat.education_certifications),
      domain_industry_experience: clampScore(cat.domain_industry_experience),
    },
    requirements_breakdown: breakdown.map((item: RequirementItem) => ({
      requirement: String(item.requirement ?? ""),
      priority: item.priority === "nice-to-have" ? "nice-to-have" : "must-have",
      status: ["met", "partial", "not_met"].includes(item.status) ? item.status : "not_met",
      evidence: String(item.evidence ?? ""),
      source: ["resume", "linkedin", "both", "none"].includes(item.source) ? item.source : "none",
    })),
    matched_skills: stringArray(obj.matched_skills),
    missing_skills: stringArray(obj.missing_skills),
    inconsistencies: stringArray(obj.inconsistencies),
    red_flags: stringArray(obj.red_flags),
    recommendation: rec as AnalysisPayload["recommendation"],
    key_statistics: stats,
    summary: String(obj.summary ?? ""),
    interview_questions: stringArray(obj.interview_questions).slice(0, 5),
  };
}

function extractJson(text: string): unknown {
  // Strip markdown code fences if the model added them despite instructions.
  const cleaned = text.replace(/^```(?:json)?\s*/m, "").replace(/```\s*$/m, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end === -1) throw new Error("Could not parse analysis output.");
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

async function callOpenAI(resumeText: string, requirementText: string, linkedinText: string): Promise<AnalysisPayload> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured for the analysis service.");

  const userMessage = [
    `<job_requirement>\n${requirementText}\n</job_requirement>`,
    `<resume>\n${resumeText}\n</resume>`,
    linkedinText ? `<linkedin_profile>\n${linkedinText}\n</linkedin_profile>` : null,
    "Analyze the candidate as instructed. Return strict JSON only.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      max_tokens: 4096,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("OpenAI API error:", res.status, body);
    if (res.status === 401) {
      throw new Error("The OpenAI API key is invalid or not configured correctly. Please check the OPENAI_API_KEY secret in Supabase Edge Functions → Secrets.");
    }
    if (res.status === 429) {
      throw new Error("The OpenAI service is rate-limited or your account has reached its usage limit. Please check your OpenAI account and try again.");
    }
    throw new Error(`The OpenAI analysis service returned an error (HTTP ${res.status}). Please try again.`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("The analysis service returned an empty response.");
  return validatePayload(extractJson(text));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { resumeText, requirementText, linkedinText } = await req.json();
    if (typeof resumeText !== "string" || typeof requirementText !== "string" || !resumeText.trim() || !requirementText.trim()) {
      return new Response(JSON.stringify({ error: "Resume and requirement text are required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let payload: AnalysisPayload;
    try {
      payload = await callOpenAI(resumeText, requirementText, linkedinText ?? "");
    } catch (error) {
      if (error instanceof Error && (
        error.message.includes("API key") ||
        error.message.includes("rate-limited") ||
        error.message.includes("usage limit") ||
        error.message.includes("HTTP ")
      )) {
        throw error;
      }
      // Retry once when the model returns malformed or incomplete JSON.
      payload = await callOpenAI(resumeText, requirementText, linkedinText ?? "");
    }

    return new Response(JSON.stringify(payload), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("analyze-candidate error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Analysis failed. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
