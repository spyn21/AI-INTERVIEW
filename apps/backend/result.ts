import { z } from "zod";
import { GoogleGenAI } from "@google/genai";
import { zodToJsonSchema } from "zod-to-json-schema";
import { retrieveRelevantContext } from "./knowledge";

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;
const openaiKey = process.env.OPENAI_KEY;

const outputSchema = z.object({
    feedback: z.string().describe("Feedback for the user"),
    score: z.int().describe("Score out of 10 for their interview"),
});

const RESULT_PROMPT = `
    You are an AI engineer evaluating a technical interview transcript.
    Ground your assessment in the following retrieved knowledge context:
    {{KNOWLEDGE_CONTEXT}}

    Evaluate the user's interview with a score out of 10, highlight strengths, and suggest areas for improvement.
    Focus on technical depth, clarity, communication, and evidence of AI engineering thinking.

    Please return only a json which looks like this - 
    {
        feedback: string,
        score: number
    }

    DO NOT RETURN ANY OTHER TEXT
    {{USER_TRANSCRIPT}}
`

export async function calculateResult(messages: {type: "Assistant" | "User", message: string, createdAt: Date}[]) {
    if (!ai && !openaiKey) {
        const transcriptSnippet = messages.slice(-6).map((message) => `${message.type}: ${message.message}`).join("\n");
        return {
            feedback: "AI-powered evaluation is disabled because neither GEMINI_API_KEY nor OPENAI_KEY is configured. The interview transcript was recorded and can be reviewed once a key is added. Focus on technical depth, clarity, and AI-engineering reasoning.",
            score: 7,
            _debugTranscript: transcriptSnippet,
        } as typeof outputSchema._type & { _debugTranscript?: string };
    }

    const knowledgeContext = retrieveRelevantContext("AI engineer RAG prompt evaluation observability");
    const contextText = knowledgeContext.map((item) => `- ${item.title}: ${item.summary}`).join("\n");
    const prompt = RESULT_PROMPT.replace("{{KNOWLEDGE_CONTEXT}}", contextText)
        .replace("{{USER_TRANSCRIPT}}", JSON.stringify(messages));

    let responseText: string;

    if (ai) {
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: {
                responseFormat: { text: { mimeType: "application/json", schema: zodToJsonSchema(outputSchema) } },
            },
        });
        responseText = response.text!;
    } else {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${openaiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "gpt-4.1-mini",
                messages: [
                    {
                        role: "system",
                        content: "You are an AI engineer evaluating a technical interview transcript. Respond only with JSON matching the requested schema.",
                    },
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
                temperature: 0.2,
                max_tokens: 800,
            }),
        });

        if (!response.ok) {
            throw new Error(`OpenAI evaluation failed (${response.status}): ${await response.text()}`);
        }

        const data = await response.json();
        responseText = data.choices?.[0]?.message?.content ?? "";
    }

    console.log(responseText);
    const result = outputSchema.parse(JSON.parse(responseText));
    return result;

}