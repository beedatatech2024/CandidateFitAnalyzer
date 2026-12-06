# Candidate Fit Analyzer

Compares a candidate's resume (and optionally their LinkedIn profile) against a job requirement and produces a match percentage, a suitability recommendation, category scores, a requirements breakdown, matched/missing skills, red flags, and suggested interview questions.

## How it works

- The browser extracts text from uploaded files (PDF via `pdfjs-dist`, DOCX via `mammoth`, TXT directly). Nothing is stored — documents live in memory for the session only and are cleared with **Clear All**.
- The extracted text is sent to a Supabase Edge Function (`analyze-candidate`), which calls the OpenAI API and returns strict JSON analysis.
- The API key lives **only** on the server. It is never exposed to the frontend.

## Setup: OpenAI API key

The edge function reads the key from a server-side secret named `OPENAI_API_KEY`. Your OpenAI key is never placed in the browser or shipped with the frontend.

Add the OpenAI key to the project's Supabase Edge Function secrets under the exact name:

```text
OPENAI_API_KEY = <your OpenAI key>
```

The function uses OpenAI's `gpt-4o-mini` model with JSON response mode. Without this server-side secret, the analysis endpoint returns a clear configuration error.

## Running

```bash
npm install
npm run dev
```

Use **Load Sample Data** to fill in a sample resume, job requirement, and LinkedIn profile text so you can test the full flow immediately.

## Exporting a LinkedIn profile as PDF

On the candidate's (or your own) LinkedIn profile page:

1. Click the **More** button below the profile headline.
2. Choose **Save to PDF**. LinkedIn downloads a PDF version of the profile.
3. Upload that PDF in the **LinkedIn Profile → Upload PDF** tab of the app.

LinkedIn does not permit automated reading of profile links, so a pasted profile link is stored as a reference only — the app never scrapes it. For accurate analysis, upload the PDF or paste the profile text.

## Notes on the analysis

- Must-have requirements are weighted about 3x more than nice-to-haves.
- All claims are grounded in the supplied text; anything not mentioned is marked "not met".
- Recommendation thresholds: Strong Fit ≥ 80%, Good Fit 65–79%, Borderline 50–64%, Not a Fit < 50%.
- The system prompt enforces a fairness rule: protected attributes (name, age, gender, race, religion, nationality, marital status, photo, etc.) are ignored; only skills, experience, education, and achievements are evaluated.
- OpenAI is used for analysis; the API key stays server-side in the edge function secret.
- This tool is AI-generated decision support. Final hiring decisions should be made by a human after interviews and verification.
