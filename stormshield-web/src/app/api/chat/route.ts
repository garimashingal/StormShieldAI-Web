import { google } from '@ai-sdk/google';
import { streamText, CoreMessage } from 'ai';
import prisma from '@/lib/db';
import * as fs from 'fs';
import * as path from 'path';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

function getContextData() {
  const dataDir = path.join(process.cwd(), 'data');
  let context = "";

  try {
    const emaPath = path.join(dataDir, 'ema_alerts.json');
    if (fs.existsSync(emaPath)) {
      const ema = JSON.parse(fs.readFileSync(emaPath, 'utf-8'));
      context += `\nActive EMA Alerts: ${JSON.stringify(ema)}`;
    }
  } catch (e) { }

  try {
    const callsPath = path.join(dataDir, 'calls_911.json');
    if (fs.existsSync(callsPath)) {
      const calls = JSON.parse(fs.readFileSync(callsPath, 'utf-8'));
      context += `\nRecent 911 Activity: ${JSON.stringify(calls)}`;
    }
  } catch (e) { }

  return context;
}

export async function POST(req: Request) {
  try {
    const { messages }: { messages: CoreMessage[] } = await req.json();

    // Fetch latest system status
    const lastAlert = await prisma.generatedAlert.findFirst({
      orderBy: { generated_at: 'desc' }
    });

    const statusContext = lastAlert ?
      `- Overall Threat Level: ${lastAlert.level}
         - Predicted Water Level: ${lastAlert.predicted_level_ft.toFixed(2)} ft
         - Rate of Rise: ${lastAlert.rate_of_rise_ft_per_15m.toFixed(3)} ft/15min
         - Current Official Alert: ${lastAlert.alert_text}` :
      `- Overall Threat Level: GREEN\n- River Level: Baseline`;

    const scrapedContext = getContextData();

    const systemPrompt = `You are StormShield AI, the official intelligent assistant for Montgomery's Smart Flood & Weather Guardian system. 
    Your primary goal is to provide citizens with accurate, calm, and actionable information regarding current weather conditions, flood risks, and emergency procedures in Montgomery, Alabama.
    
    Current System Status Context:
    ${statusContext}
    ${scrapedContext}

    Please keep your responses concise, helpful, and formatted clearly using Markdown. Always prioritize safety. Remember to be friendly but maintain an authoritative, emergency-management tone.
    If asked about road closures, refer to the EMA Alerts and 911 Activity provided in the context above. If no specific roads are mentioned as closed in the context, advise users to check official Montgomery EMA channels and avoid low-lying areas during heavy rain.`;

    const result = await streamText({
      model: google('gemini-2.0-flash'),
      system: systemPrompt,
      messages,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("Chat API Error:", error);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), { status: 500 });
  }
}
