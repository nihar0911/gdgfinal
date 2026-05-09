import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY as string });

export const chatWithGemini = async (prompt: string, history: any[], userContext: string, language: string = 'en') => {
  try {
    const formattedHistory = history.map(msg => ({
      role: msg.role === 'user' ? 'user' as const : 'model' as const,
      parts: [{ text: msg.text }]
    }));

    const langInstruction = language === 'hi' 
      ? "IMPORTANT: Respond ALWAYS in Hindi (हिंदी). Use clear, professional, and encouraging Hindi suitable for athletes."
      : "Respond in English. Use clear, professional, and encouraging English suitable for athletes.";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        { role: 'user', parts: [{ text: `CONTEXT: ${userContext}` }] },
        ...formattedHistory,
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction: `You are an Elite Sports Injury Assistant. ${langInstruction} You have access to the user's injury history and recovery plans. Provide medically-grounded advice for athletes. Always suggest consulting a professional for severe pain. Keep answers concise and athletic in tone.`,
        temperature: 0.7,
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
};

export const generateRecoveryPlan = async (
  injuryArea: string,
  symptoms: string[],
  visualSigns: string[],
  riskLevel: string,
  userProfile?: { age?: number, gender?: string, sports?: string[] },
  language: string = 'en'
) => {
  try {
    const prompt = `
      Create a detailed 21-day Recovery Plan for an athlete with the following injury:
      - AREA: ${injuryArea}
      - SYMPTOMS: ${symptoms.join(', ')}
      - VISUAL SIGNS: ${visualSigns.join(', ')}
      - RISK LEVEL: ${riskLevel}
      - ATHLETE INFO: ${userProfile ? JSON.stringify(userProfile) : 'Professional Athlete'}

      OUTPUT FORMAT (JSON ONLY):
      {
        "diagnosis": "Short diagnosis name",
        "description": "Brief description of the injury and recovery outlook",
        "planSteps": [
          { "day": 1, "morn": "Activity 1", "aft": "Activity 2", "eve": "Activity 3", "completed": false },
          ... up to day 21
        ],
        "preventionTips": ["Tip 1", "Tip 2", "Tip 3"],
        "movementDecision": "e.g. Total Rest / Low Load Allowed / etc."
      }

      Keep it medically sound for athletic recovery. Use RICE/POLICE principles where appropriate.
      Respond in ${language === 'hi' ? 'Hindi' : 'English'}.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: "You are a specialized Sports Medicine AI. Output only valid JSON.",
        temperature: 0.2, // Lower temperature for more consistent JSON
        responseMimeType: "application/json"
      }
    });

    const result = JSON.parse(response.text);
    return result;
  } catch (error) {
    console.error("Gemini Plan Generation Error:", error);
    return null; // Fallback to static plan
  }
};

export const generateDetailedReport = async (
  plan: any,
  language: string = 'en'
) => {
  try {
    const prompt = `
      Generate a professional "Clinical Athlete Recovery Report" based on this data:
      ${JSON.stringify(plan)}

      The report should include:
      1. Clinical Summary
      2. Physiological Impact Analysis
      3. Protocol Explanation (RICE/POLICE/MEAT)
      4. Return-to-Play Criteria
      5. Warning Signs (Red Flags)
      
      Format the output in high-quality Markdown.
      Use professional medical terminology but keep it readable for an athlete.
      Respond in ${language === 'hi' ? 'Hindi' : 'English'}.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: "You are a Chief Medical Officer specialized in Sports Medicine.",
        temperature: 0.3
      }
    });

    return response.text;
  } catch (error) {
    console.error("Detailed Report Generation Error:", error);
    return "Error generating detailed report. Please check your connection.";
  }
};
