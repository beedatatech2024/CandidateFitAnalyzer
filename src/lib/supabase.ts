import { createClient } from '@supabase/supabase-js';
import type { RequirementItem } from './types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ComparisonRow {
  id: string;
  resume_name: string;
  job_title: string;
  resume_text: string;
  requirements_text: string;
  match_score: number;
  results: RequirementItem[];
  created_at: string;
}
