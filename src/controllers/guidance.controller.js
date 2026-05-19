import { findRelevantHymns, getShabadByHymn } from "../services/shabad.service.js";
import { processUserInput, rankRelevantShabads, generateGuidance } from "../includes/functions.js";
 
export const getGuidance = async (req, res) => {
    try {
        const { input } = req.body;
        console.log("POST /api/guidance --- hit");

        if (!input) {
            return res.status(400).json({ message: "Input is required!" });
        }

        const aiData = await processUserInput(input);
        console.log("AI input processed");

        const hymnIds = await findRelevantHymns(
            aiData.keywords,
            aiData.concepts
        );

        const shabads = [];
        for (const id of hymnIds) {
            const s = await getShabadByHymn(id);
            shabads.push(s);
        }

        const topHymnIds = await rankRelevantShabads(input, aiData, shabads);
        const rankedShabads = topHymnIds
            .map((id) => shabads.find((s) => Number(s.hymn) === Number(id)))
            .filter(Boolean);
        const selectedShabads = rankedShabads.slice(0, 3);

        const guidance = await generateGuidance(input, selectedShabads);
        const selected_shabads = selectedShabads.map((s) => ({
            hymn: s.hymn,
            gurbani: (s.full_text || "").slice(0, 500),
            translation: (s.translation || "").slice(0, 500),
        }));

        res.json({
            cleaned_input: aiData.cleaned,
            keywords: aiData.keywords,
            concepts: aiData.concepts,
            matched_hymns: selectedShabads.map((s) => s.hymn),
            selected_shabads,
            guidance,
        });
    } catch (error) {
        console.error("getGuidance error:", error);
        res.status(500).json({ message: "Server error" });
    }
};