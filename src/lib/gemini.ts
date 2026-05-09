import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY as string });

export const MODELS = {
  GENERAL: "gemini-3-flash-preview",
  VISION: "gemini-3-flash-preview",
};

export const verifyAnatomy = async (imageData: string, bodyPart: string): Promise<{ match: boolean; reason: string }> => {
  try {
    const response = await ai.models.generateContent({
      model: MODELS.VISION,
      contents: [
        {
          parts: [
            { text: `Analyze this image. Does it contain the body part: "${bodyPart}"? Return JSON matching the schema.` },
            { inlineData: { mimeType: "image/jpeg", data: imageData.split(',')[1] } }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            match: { type: Type.BOOLEAN },
            reason: { type: Type.STRING }
          },
          required: ["match", "reason"]
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Verification Error:", error);
    return { match: true, reason: "Error bypassing verification" }; // Default to pass on AI failure
  }
};
