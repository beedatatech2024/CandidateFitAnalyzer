import type { AnalysisResult } from './types';

export class AnalysisError extends Error {}

export async function runAnalysis(
  resumeText: string,
  requirementText: string,
  linkedinText: string,
): Promise<AnalysisResult> {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-candidate`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ resumeText, requirementText, linkedinText }),
  });

  if (!response.ok) {
    let message = 'Analysis failed. Please try again.';
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      // keep default message
    }
    throw new AnalysisError(message);
  }

  const data = await response.json();
  if (!data || typeof data.overall_match_percent !== 'number' || !Array.isArray(data.requirements_breakdown)) {
    throw new AnalysisError('The analysis returned an unexpected result. Please try again.');
  }
  return data as AnalysisResult;
}
