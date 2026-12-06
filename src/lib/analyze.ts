export type MatchStatus = 'strong' | 'partial' | 'missing';

export interface RequirementResult {
  requirement: string;
  status: MatchStatus;
  score: number;
  evidence: string[];
}

export interface AnalysisResult {
  matchScore: number;
  results: RequirementResult[];
  strongCount: number;
  partialCount: number;
  missingCount: number;
}

interface SkillAlias {
  canonical: string;
  aliases: string[];
}

/**
 * Well-known technology/skill aliases so "JS", "JavaScript", "React.js",
 * "Postgres", "PostgreSQL" etc. all normalize to the same concept.
 */
const SKILL_ALIASES: SkillAlias[] = [
  { canonical: 'javascript', aliases: ['javascript', 'js', 'ecmascript', 'es6'] },
  { canonical: 'typescript', aliases: ['typescript', 'ts'] },
  { canonical: 'react', aliases: ['react', 'react.js', 'reactjs'] },
  { canonical: 'node.js', aliases: ['node', 'node.js', 'nodejs'] },
  { canonical: 'python', aliases: ['python', 'py'] },
  { canonical: 'sql', aliases: ['sql', 'postgres', 'postgresql', 'mysql', 'sqlite'] },
  { canonical: 'aws', aliases: ['aws', 'amazon web services'] },
  { canonical: 'docker', aliases: ['docker', 'containers', 'containerization'] },
  { canonical: 'kubernetes', aliases: ['kubernetes', 'k8s'] },
  { canonical: 'ci/cd', aliases: ['ci/cd', 'cicd', 'continuous integration', 'continuous delivery'] },
  { canonical: 'git', aliases: ['git', 'github', 'gitlab', 'version control'] },
  { canonical: 'rest api', aliases: ['rest', 'rest api', 'restful', 'api development', 'apis'] },
  { canonical: 'graphql', aliases: ['graphql'] },
  { canonical: 'agile', aliases: ['agile', 'scrum', 'kanban'] },
  { canonical: 'testing', aliases: ['testing', 'unit tests', 'unit testing', 'jest', 'vitest', 'test automation'] },
  { canonical: 'leadership', aliases: ['leadership', 'led', 'mentoring', 'mentored', 'team lead'] },
  { canonical: 'communication', aliases: ['communication', 'communication skills', 'collaboration', 'collaborative'] },
  { canonical: 'problem solving', aliases: ['problem solving', 'problem-solving', 'analytical'] },
  { canonical: 'machine learning', aliases: ['machine learning', 'ml', 'ai'] },
  { canonical: 'figma', aliases: ['figma'] },
  { canonical: 'tailwind', aliases: ['tailwind', 'tailwindcss', 'tailwind css'] },
  { canonical: 'next.js', aliases: ['next.js', 'nextjs', 'next js'] },
  { canonical: 'vue', aliases: ['vue', 'vue.js', 'vuejs'] },
  { canonical: 'angular', aliases: ['angular'] },
  { canonical: 'java', aliases: ['java'] },
  { canonical: 'c++', aliases: ['c++', 'cpp'] },
  { canonical: 'c#', aliases: ['c#', 'csharp', '.net'] },
  { canonical: 'php', aliases: ['php', 'laravel'] },
  { canonical: 'ruby', aliases: ['ruby', 'ruby on rails', 'rails'] },
  { canonical: 'go', aliases: ['go', 'golang'] },
  { canonical: 'rust', aliases: ['rust'] },
  { canonical: 'security', aliases: ['security', 'cybersecurity', 'information security'] },
  { canonical: 'devops', aliases: ['devops', 'sre'] },
  { canonical: 'data analysis', aliases: ['data analysis', 'analytics', 'data analytics'] },
  { canonical: 'project management', aliases: ['project management', 'pmp', 'project planning'] },
  { canonical: 'product management', aliases: ['product management', 'product owner'] },
  { canonical: 'design', aliases: ['design', 'ui', 'ux', 'ui/ux', 'user experience', 'user interface'] },
  { canonical: 'marketing', aliases: ['marketing', 'seo', 'content marketing'] },
  { canonical: 'sales', aliases: ['sales', 'crm', 'business development'] },
  { canonical: 'customer service', aliases: ['customer service', 'customer support', 'client relations'] },
  { canonical: 'accounting', aliases: ['accounting', 'bookkeeping', 'financial reporting'] },
  { canonical: 'excel', aliases: ['excel', 'spreadsheets', 'microsoft office'] },
];

/** Degree / education requirement detection. */
const DEGREE_PATTERNS: { canonical: string; pattern: RegExp }[] = [
  { canonical: 'bachelor’s degree', pattern: /\bb(a|s)c?['’]?s?\s+degree\b|\bbachelor/i },
  { canonical: 'master’s degree', pattern: /\bm(a|s)c?['’]?s?\s+degree\b|\bmaster/i },
  { canonical: 'phd', pattern: /\bph\.?d\b|\bdoctorate/i },
  { canonical: 'degree', pattern: /\bdegree\b|\buniversity\b|\bcollege\b/ },
];

/** Years-of-experience requirement detection, e.g. "5+ years". */
const YEARS_PATTERN = /(\d+)\s*\+?\s*(?:-?\s*\d+\s*)?years?(?:\s+of)?(?:\s+\w+)?\s+experience/i;

function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/[.,;:!()[\]]/g, ' ').replace(/\s+/g, ' ').trim();
}

function findCanonical(term: string): string | null {
  const t = normalizeToken(term);
  if (!t) return null;
  for (const entry of SKILL_ALIASES) {
    if (entry.aliases.includes(t)) return entry.canonical;
  }
  // Also match multi-word aliases inside the term (e.g. "strong communication skills")
  for (const entry of SKILL_ALIASES) {
    for (const alias of entry.aliases) {
      if (alias.includes(' ') && t.includes(alias)) return entry.canonical;
    }
  }
  return null;
}

function splitRequirements(text: string): string[] {
  return text
    .split(/\n|(?<=[.;!?])\s+(?=[A-Z0-9])|,\s*(?=\w)/)
    .map((s) => s.replace(/^[\s\-*•·\d.)\]]+/, '').trim())
    .filter((s) => s.length > 2);
}

function extractYears(requirement: string): number | null {
  const m = requirement.match(YEARS_PATTERN);
  return m ? parseInt(m[1], 10) : null;
}

function extractResumeYears(resume: string): number | null {
  let max = 0;
  const re = /(\d+)\s*\+?\s*years?(?:\s+of)?(?:\s+[a-z]+)*\s+experience/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(resume)) !== null) {
    const n = parseInt(m[1], 10);
    if (n > max && n <= 50) max = n;
  }
  return max > 0 ? max : null;
}

function findEvidence(requirement: string, resume: string, canonical: string | null): string[] {
  const evidence: string[] = [];
  const sentences = resume.split(/(?<=[.!?\n])/).map((s) => s.trim()).filter(Boolean);

  const coreTerms = normalizeToken(requirement)
    .split(' ')
    .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'years', 'experience', 'strong', 'proven', 'ability', 'plus', 'required', 'must'].includes(w));

  for (const sentence of sentences) {
    const norm = normalizeToken(sentence);
    let hit = false;

    if (canonical && norm.includes(canonical)) hit = true;

    if (!hit) {
      for (const term of coreTerms) {
        if (norm.includes(term)) {
          hit = true;
          break;
        }
      }
    }

    if (hit) {
      evidence.push(sentence.length > 160 ? sentence.slice(0, 157) + '…' : sentence);
      if (evidence.length >= 3) break;
    }
  }
  return evidence;
}

export function analyzeMatch(resume: string, requirementsText: string): AnalysisResult {
  const requirements = splitRequirements(requirementsText);
  const results: RequirementResult[] = [];

  const resumeYears = extractResumeYears(resume);
  const resumeLower = normalizeToken(resume);

  for (const req of requirements) {
    const reqLower = normalizeToken(req);
    let score = 0;
    let status: MatchStatus = 'missing';

    // --- Education requirements ---
    const degreeHit = DEGREE_PATTERNS.find((d) => d.pattern.test(req));
    if (degreeHit) {
      const hasIt = DEGREE_PATTERNS.some(
        (d) => d.pattern.test(resume) && d.canonical === degreeHit.canonical
      ) || /b\.?s\.?\b|b\.?a\.?\b|university|college|bachelor/i.test(resume);
      score = hasIt ? 100 : 20;
      status = hasIt ? 'strong' : 'missing';
      results.push({ requirement: req, status, score, evidence: hasIt ? findEvidence(req, resume, degreeHit.canonical) : [] });
      continue;
    }

    // --- Years of experience ---
    const reqYears = extractYears(req);
    if (reqYears !== null) {
      if (resumeYears !== null && resumeYears >= reqYears) {
        score = 100;
        status = 'strong';
      } else if (resumeYears !== null && resumeYears >= Math.ceil(reqYears * 0.6)) {
        score = 60;
        status = 'partial';
      } else {
        score = 15;
        status = 'missing';
      }
      results.push({
        requirement: req,
        status,
        score,
        evidence: resumeYears !== null ? [`${resumeYears}+ years of experience mentioned in resume`] : [],
      });
      continue;
    }

    // --- Skill / keyword matching ---
    const canonical = findCanonical(req);
    const found = canonical ? resumeLower.includes(canonical) : false;

    // Fallback: check individual meaningful words from the requirement
    const coreTerms = reqLower
      .split(' ')
      .map((w) => w.replace(/[^a-z0-9+#./-]/g, ''))
      .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'years', 'experience', 'strong', 'proven', 'ability', 'plus', 'required', 'must', 'work', 'working', 'knowledge', 'skills', 'skill', 'experience'].includes(w));

    const matchedTerms = coreTerms.filter((w) => resumeLower.includes(w));

    if (found || (coreTerms.length > 0 && matchedTerms.length / coreTerms.length >= 0.6)) {
      score = 100;
      status = 'strong';
    } else if (matchedTerms.length > 0) {
      score = Math.round((matchedTerms.length / coreTerms.length) * 100);
      status = 'partial';
    } else {
      score = 0;
      status = 'missing';
    }

    results.push({ requirement: req, status, score, evidence: findEvidence(req, resume, canonical) });
  }

  const strongCount = results.filter((r) => r.status === 'strong').length;
  const partialCount = results.filter((r) => r.status === 'partial').length;
  const missingCount = results.filter((r) => r.status === 'missing').length;
  const matchScore = results.length === 0
    ? 0
    : Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length);

  return { matchScore, results, strongCount, partialCount, missingCount };
}
