import { GoogleGenAI, Type } from "@google/genai";
import { FoodAnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeFoodImage(
  base64Image: string,
  mimeType: string,
  userDescription?: string
): Promise<FoodAnalysisResult | null> {
  try {
    const prompt = `Görseldeki yemeği analiz et. 
    Kullanıcı Açıklaması: ${userDescription || "Yok"}. 
    
    Görevlerin:
    1. Yemeğin adını tam olarak belirle.
    2. Yemeğin porsiyon büyüklüğünü ve 3 boyutlu hacmini tahmin et.
    3. Bu hacme dayanarak en doğru kalori miktarını hesapla.
    4. Kısa ve iştah açıcı bir açıklama yaz.
    
    Yanıtı şu JSON formatında dön: 
    {
      "foodName": "Yemek Adı",
      "estimatedCalories": sayı,
      "confidence": 0-1 arası sayı,
      "description": "Kısa açıklama"
    }
    
    Çok hızlı ol ve sadece JSON dön.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash", // Use 2.0 Flash for maximum speed
      contents: [
        {
          parts: [
            { inlineData: { data: base64Image, mimeType } },
            { text: prompt },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            foodName: { type: Type.STRING },
            estimatedCalories: { type: Type.NUMBER },
            confidence: { type: Type.NUMBER },
            description: { type: Type.STRING },
          },
          required: ["foodName", "estimatedCalories", "confidence", "description"],
        },
        candidateCount: 1,
        temperature: 0, 
      },
    });

    if (!response.text) return null;
    const result = JSON.parse(response.text.trim());
    
    // Ensure estimatedCalories is a number and rounded
    return {
      ...result,
      estimatedCalories: Math.round(Number(result.estimatedCalories))
    } as FoodAnalysisResult;
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return null;
  }
}
