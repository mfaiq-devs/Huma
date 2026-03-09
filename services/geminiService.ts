
import { GoogleGenAI, Chat, GenerateContentResponse, Type, Modality } from "@google/genai";
import { AppMode, Message, EvaluationReport } from "../types";
import { SYSTEM_PROMPTS } from "../constants";

class GeminiService {
  private ai: GoogleGenAI;
  private sessions: Map<AppMode, Chat> = new Map();

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
  }

  private getChat(mode: AppMode): Chat {
    if (!this.sessions.has(mode)) {
      const chat = this.ai.chats.create({
        model: 'gemini-3-pro-preview',
        config: {
          systemInstruction: SYSTEM_PROMPTS[mode],
          temperature: 0.7,
        },
      });
      this.sessions.set(mode, chat);
    }
    return this.sessions.get(mode)!;
  }

  private async withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      // Check if it's a 429 error
      const isRateLimit = error?.status === 429 || (error?.message && error.message.includes('429'));
      if (retries > 0 && isRateLimit) {
        console.warn(`Rate limit exceeded, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.withRetry(fn, retries - 1, delay * 2);
      }
      throw error;
    }
  }

  async sendMessage(mode: AppMode, message: string): Promise<string> {
    const chat = this.getChat(mode);
    try {
      const response: GenerateContentResponse = await this.withRetry(() => chat.sendMessage({ message }));
      return response.text || "I'm sorry, I couldn't process that request.";
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw new Error("Failed to connect to the medical knowledge base.");
    }
  }

  async textToSpeech(text: string, voiceName: string): Promise<string> {
    try {
      const response = await this.withRetry(() => this.ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }));
      return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
    } catch (error) {
      console.error("TTS Error:", error);
      return "";
    }
  }

  async evaluate(history: Message[]): Promise<EvaluationReport> {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    const transcript = history.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
    
    try {
      const response = await this.withRetry(() => ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Evaluate this medical simulation transcript:\n\n${transcript}`,
        config: {
          systemInstruction: SYSTEM_PROMPTS.EVALUATOR,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
              communicationRating: { type: Type.NUMBER },
              medicalAccuracyRating: { type: Type.NUMBER },
              overallFeedback: { type: Type.STRING },
              recommendations: { type: Type.STRING },
            },
            required: ["strengths", "weaknesses", "communicationRating", "medicalAccuracyRating", "overallFeedback", "recommendations"]
          }
        }
      }));
      
      return JSON.parse(response.text || '{}');
    } catch (error) {
      console.error("Evaluation Error:", error);
      throw new Error("Failed to generate evaluation.");
    }
  }

  resetSession(mode: AppMode) {
    this.sessions.delete(mode);
  }
}

export const geminiService = new GeminiService();
