# Project memory

## Product intent & audience

- App: "Candidate Fit Analyzer" — compares a candidate's resume plus optional LinkedIn profile against a job requirement; outputs match %, recommendation badge, and supporting stats.
- Audience: recruiters/hiring evaluators assessing candidate fit; supports decision-making, not decisions.
- Flows: three input cards (resume, requirement, optional LinkedIn) → "Analyze Candidate" → results dashboard (gauge, stats, breakdown, skills, red flags, summary, interview questions) → Export Report (.doc) / Copy Summary / Analyze Another.
- "Load Sample Data" fills all inputs for testing; "Clear All" resets the session.
- Settings dialog: header button on both input and results screens showing how to set up the OpenAI key.

## Brand personality & voice

- Professional, clean, decision-support oriented; helpful inline guidance (LinkedIn export how-to tooltip, privacy note, setup instructions in Settings dialog).
- Footer disclaimer: analysis is AI-generated decision support; humans make final hiring decisions.

## Visual design & UX direction

- White/slate palette with indigo accent; rounded cards, soft shadows, Inter font (loaded via HTML head, not CSS `@import`).
- Three-card input layout, responsive (multi-column desktop → stacked mobile); tabs per card (Upload/Paste; LinkedIn adds Profile Link tab).
- Upload UX: drag-and-drop, 5 MB limit, file name + Remove + collapsible extracted-text preview; inline validation + toasts for errors.
- Results: animated circular gauge (green ≥80, blue 65–79, amber 50–64, red <50) with recommendation badge; stat cards, resume-vs-LinkedIn bars, category progress bars, filterable requirements table, green/red skill chips; red-flags section only when non-empty.
- Settings modal: copyable `OPENAI_API_KEY` secret name, Supabase setup steps, reminder key never belongs in the browser.
- Accessibility: labels, keyboard nav, aria labels on tabs and gauge, sufficient contrast.
- Components: FileOrPasteInput, LinkedInInput, ResultsDashboard, MatchGauge, RequirementsTable, SettingsDialog; shared text-extraction utility.

## Decisions, constraints & rationale

- Analysis is server-side via Supabase Edge Function using OpenAI (`gpt-4o-mini`, JSON response mode, strict schema: category scores, requirements breakdown with evidence/source, matched/missing skills, inconsistencies, red flags, recommendation, key stats, summary, 5 interview questions).
- API key (`OPENAI_API_KEY`) lives only in edge function secrets — never in frontend; Settings dialog guides setup.
- Must-have requirements weighted ~3x nice-to-have; thresholds Strong ≥80 / Good 65–79 / Borderline 50–64 / Not a Fit <50; unmet must-have can drop one level. Fairness rule: ignore protected attributes.
- LinkedIn links validated (linkedin.com/in/...), saved as reference only — never scraped; link-only input triggers a warning and resume-only analysis.
- Privacy: no persistence of resumes/profiles — session memory only.
- Report export: "Export Report (.doc)" button produces a Word-compatible formatted report; chosen over PDF to avoid extra PDF libraries.
- Report graphs: user reported missing score graphs in downloaded report; cause was CSS `<div>` bars ignored by Word. Fix: table-based colored bars with inline widths — Word-friendly markup for overall match, resume match, LinkedIn match, and category scores. Lesson: export markup must use inline styles/tables, not CSS classes.
- Text extraction client-side (pdfjs-dist/mammoth); stack: Vite + React + TypeScript, Tailwind, lucide-react, `@/` alias to `src/`; no extra UI packages.
- Build and type-check pass after graph fix; database helper uses current shared result type.

## Open questions & assumptions

- Pending: user must add `OPENAI_API_KEY` to edge function secrets before analysis works end-to-end.
- Confirm user is satisfied with the Word-compatible table bars (they should re-download a fresh report; old files won't update).
- Confirm `.doc` export is sufficient vs. true PDF/`.docx` if user follows up.
- Assumed single-user, no-auth usage; no cross-session storage desired (confirm if history should return).
- Edge function deployment target assumed Supabase.