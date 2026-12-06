export type Priority = 'must-have' | 'nice-to-have';
export type RequirementStatus = 'met' | 'partial' | 'not_met';
export type EvidenceSource = 'resume' | 'linkedin' | 'both' | 'none';
export type Recommendation = 'Strong Fit' | 'Good Fit' | 'Borderline' | 'Not a Fit';

export interface RequirementItem {
  requirement: string;
  priority: Priority;
  status: RequirementStatus;
  evidence: string;
  source: EvidenceSource;
}

export interface CategoryScores {
  required_skills: number;
  preferred_skills: number;
  years_of_experience: number;
  education_certifications: number;
  domain_industry_experience: number;
}

export interface AnalysisResult {
  overall_match_percent: number;
  resume_match_percent: number;
  linkedin_match_percent: number | null;
  category_scores: CategoryScores;
  requirements_breakdown: RequirementItem[];
  matched_skills: string[];
  missing_skills: string[];
  inconsistencies: string[];
  red_flags: string[];
  recommendation: Recommendation;
  key_statistics: string[];
  summary: string;
  interview_questions: string[];
}

export const CATEGORY_LABELS: Record<keyof CategoryScores, string> = {
  required_skills: 'Required Skills',
  preferred_skills: 'Preferred Skills',
  years_of_experience: 'Years of Experience',
  education_certifications: 'Education & Certifications',
  domain_industry_experience: 'Domain & Industry Experience',
};
