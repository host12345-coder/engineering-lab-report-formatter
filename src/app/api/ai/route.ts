import { requireUser } from "@/lib/auth";
import { fail, handle, ok, readJson, str } from "@/lib/api";

export const runtime = "nodejs";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

function apiKey(): string | undefined {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    undefined
  );
}

const MODES: Record<string, { instruction: string; maxChars: number }> = {
  improve: {
    instruction:
      "Improve grammar, clarity and academic tone of the supplied laboratory text. Preserve every technical fact, number and claim exactly. Do not add results, measurements or citations.",
    maxChars: 12000,
  },
  structure: {
    instruction:
      "Review the supplied report section headings and content. Recommend a logical IEEE/ACM/APA laboratory report structure, list which expected sections are missing or thin, and give short actionable fixes. Do not invent content.",
    maxChars: 12000,
  },
  summarize: {
    instruction:
      "Summarise the supplied laboratory findings in 4-6 concise academic sentences. Only use facts present in the input. Flag any place where a result would be needed but is missing.",
    maxChars: 12000,
  },
  observations: {
    instruction:
      "Organise the supplied raw laboratory observations into a clean, numbered list and a suggested data-table schema. Never invent measurements; if data is missing, insert a bracketed placeholder.",
    maxChars: 12000,
  },
  checklist: {
    instruction:
      "Act as a lab report grader. Produce a short checklist of formatting and completeness issues (headings, captions, table/figure numbering, equations, references) and concrete corrections for the supplied report.",
    maxChars: 15000,
  },
};

export async function GET() {
  return ok({
    configured: Boolean(apiKey()),
    model: MODEL,
    provider: "Google Gemini",
    note: "The assistant is optional and never alters your stored content automatically.",
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    await requireUser();
    const key = apiKey();
    if (!key) {
      return fail(
        "The Gemini writing assistant is not configured for this deployment. Add a GEMINI_API_KEY environment variable to enable it — no AI output is simulated in the meantime.",
        503,
        { configured: false },
      );
    }
    const body = await readJson<Record<string, unknown>>(request);
    const mode = str(body.mode, 30) || "improve";
    const config = MODES[mode] ?? MODES.improve;
    const content = str(body.content, config.maxChars).trim();
    if (content.length < 20) return fail("Add at least a paragraph of text before requesting assistance.");
    const context = str(body.context, 600);

    const system = [
      "You are LabFormat AI, an academic formatting assistant for engineering laboratory reports.",
      "Hard rules: never fabricate experimental results, measurements, simulated outputs, references or DOIs.",
      "Never claim that a DOI was verified. If something is missing, say it is missing and show a bracketed placeholder.",
      "Preserve the student's original technical meaning. Keep the response under 400 words, plain text with short headings and bullets.",
      context ? `Report context: ${context}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const prompt = `${config.instruction}\n\n--- STUDENT TEXT START ---\n${content}\n--- STUDENT TEXT END ---`;

    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(45000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.25, maxOutputTokens: 900, topP: 0.9 },
          }),
        },
      );
    } catch {
      return fail("The Gemini API could not be reached. Your report content is unchanged.", 502);
    }

    if (!response.ok) {
      const detail = await response.text();
      return fail(
        `Gemini returned HTTP ${response.status}. ${detail.slice(0, 180)} Your report content is unchanged.`,
        response.status === 429 ? 429 : 502,
      );
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const result = payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!result) return fail("Gemini returned an empty response.", 502);
    return ok({
      result,
      model: MODEL,
      notice: "AI suggestions are optional. Review every sentence before applying it — nothing was saved automatically.",
    });
  });
}
