import client from "../services/ai.service.js";
 
const extractJSON = (text) => {
    if (!text) return null;

    // Remove ```json ``` wrappers if present
    const cleaned = text
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

    const match = cleaned.match(/\{[\s\S]*\}/);

    return match ? match[0] : null;
};

const normalizeTerms = (items = []) => {
    return [...new Set(
        items
        .map((item) => String(item || "").toLowerCase().trim())
        .filter(Boolean)
    )];
};

export const processUserInput = async (input) => {
    const prompt = `
        You are an NLP assistant for Gurbani guidance search.

        User input:
        "${input}"

        Tasks:
        1. Rewrite the user message clearly in simple English.
        2. Extract 5-10 high-signal search keywords only (single words or short phrases).
        3. Extract 3-6 concepts/emotions (e.g. fear, ego, attachment, grief, peace, hukam, seva).
        4. Keep terms spiritually meaningful and searchable in English translation text.
        5. Exclude filler words and duplicates.

        Return ONLY valid JSON (no explanation):
        {
        "cleaned": "...",
        "keywords": ["..."],
        "concepts": ["..."],
        "intent": "one short sentence"
        }
    `;

    try {
        const text = await client.generate(prompt);

        const jsonString = extractJSON(text);

        if (!jsonString) throw new Error("No JSON found");

        const parsed = JSON.parse(jsonString);
        return {
            cleaned: parsed.cleaned || input,
            keywords: normalizeTerms(parsed.keywords),
            concepts: normalizeTerms(parsed.concepts),
            intent: parsed.intent || "",
        };
    } catch (err) {
        console.error("processUserInput error:", err);
        // Fallback (NO AI dependency)
        return {
        cleaned: input,
        keywords: normalizeTerms(input.split(/\W+/)),
        concepts: [],
        intent: "",
        };
    }
};

export const rankRelevantShabads = async (userInput, aiData, shabads) => {
    const targetCount = 3;
    const candidates = shabads.slice(0, 20).map((s) => ({
        hymn: s.hymn,
        translation_preview: (s.translation || "").slice(0, 500),
    }));

    if (candidates.length <= targetCount) return candidates.map((c) => c.hymn);

    const prompt = `
        You are ranking Gurbani translation candidates for relevance.

        User input:
        "${userInput}"

        Cleaned intent:
        "${aiData.cleaned}"

        Keywords: ${aiData.keywords.join(", ")}
        Concepts: ${aiData.concepts.join(", ")}

        Candidates:
        ${candidates.map((c, i) => `${i + 1}. hymn=${c.hymn}\n${c.translation_preview}`).join("\n\n")}

        Task:
        - Pick the best 3 hymn values by semantic relevance.
        - Prefer responses that directly address the emotional/spiritual issue.
        - Avoid weak keyword-only matches.

        Return ONLY JSON:
        {
        "top_hymns": [123, 456, 789]
        }
    `;

    try {
        const text = await client.generate(prompt);
        const jsonString = extractJSON(text);
        if (!jsonString) throw new Error("No JSON found");

        const parsed = JSON.parse(jsonString);
        const picked = new Set((parsed.top_hymns || []).map((h) => Number(h)));
        const ordered = shabads
        .filter((s) => picked.has(Number(s.hymn)))
        .map((s) => s.hymn);

        if (ordered.length > 0) return ordered.slice(0, targetCount);
        return shabads.slice(0, targetCount).map((s) => s.hymn);
    } catch (err) {
        console.error("rankRelevantShabads error:", err);
        return shabads.slice(0, targetCount).map((s) => s.hymn);
    }
};

export const generateGuidance = async (userInput, shabads) => {
  try {

    const limitedShabads = shabads.slice(0, 3);

    const prompt = `
        User feeling:
        "${userInput}"

        Here are Gurbani references:

        ${limitedShabads.map((s, i) => `
        ${i + 1}. (hymn ${s.hymn})
        Translation: ${s.translation.slice(0, 350)}
        Original: ${s.full_text.slice(0, 200)}
        `).join("\n")}

        Task:
        - Respond like a calm scholar/teacher in chat style.
        - Keep it compassionate, practical, and grounded in Gurbani.
        - Use MAX 4 Gurbani examples total.
        - For each example, include:
        1) exact quote line from Original text (as given above)
        2) short translation reference (from Translation text above)
        3) one-line explanation connected to user's situation

        Output format (strict):
        Step 1: Understanding the Cause
        - Up to 2-4 Gurbani-based examples that explain root cause.

        Step 2: Healing and Action
        - Up to 2-4 Gurbani-based examples that guide solution.
        - Then add 3 practical daily actions.

        Final:
        - One short calming closing line.

        Keep response concise (about 220-300 words). Avoid long essays.
    `;

    const text = await client.generate(prompt);

        //Fallback if AI fails
        if (!text || text.trim().length === 0) {
        return {
            message: "Here are some relevant shabads:",
            shabads: limitedShabads,
        };
        }

        return text;
    } catch (err) {
        console.error("generateGuidance error:", err);

        //Fallback response (NO AI)
        return {
        message: "Here are relevant Gurbani lines for reflection:",
        shabads: shabads.slice(0, 5),
        };
    }
};