import { google } from '@ai-sdk/google';
import { generateText } from 'ai';

export const model = google('gemini-2.5-flash');

export async function generateAlertText(level: string, predictedFt: number, rateOfRise: number) {
    const prompt = `You are an emergency alert system for Montgomery, Alabama.
Current alert level: ${level}
Predicted water level: ${predictedFt.toFixed(2)} ft
Rate of rise: ${rateOfRise.toFixed(3)} ft/15 min

Generate a single-paragraph plain-language public alert under 60 words.
Include: which roads/areas to avoid (e.g. Sligo Creek, if applicable), expected timing, recommended actions.
Do not include any markdown formatting.`;

    try {
        const { text } = await generateText({
            model,
            prompt,
            system: "You are the official StormShield AI alert generator. Be concise, authoritative, and focused on public safety.",
        });
        return text.trim();
    } catch (error) {
        console.error("Gemini Alert Generation failed:", error);
        // Generic fallback logic matching the original Python _fallback_alert_text
        if (level === "RED") {
            return `FLOOD WARNING: Water levels at Sligo Creek projected to reach ${predictedFt.toFixed(1)} ft, exceeding flood stage. Avoid low-lying roads, move vehicles to higher ground, and follow EMA evacuation guidance immediately.`;
        } else if (level === "YELLOW") {
            return `FLOOD WATCH: Water levels rising at ${rateOfRise.toFixed(2)} ft/15 min. Predicted level: ${predictedFt.toFixed(1)} ft. Avoid underpasses and creek crossings. Monitor EMA updates and be ready to move quickly.`;
        } else {
            return `All clear. Current predicted water level is ${predictedFt.toFixed(1)} ft, well below flood stage. Continue to monitor StormShield AI for updates.`;
        }
    }
}
