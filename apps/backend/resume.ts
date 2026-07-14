import { prisma } from "./db";

const model = "text-embedding-3-small";

async function embed(input: string): Promise<number[]> {
  if (!process.env.OPENAI_KEY) throw new Error("OPENAI_KEY is required for embeddings.");
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, input }),
  });
  if (!response.ok) throw new Error(`Embedding request failed (${response.status}).`);
  const data = await response.json() as { data: Array<{ embedding: number[] }> };
  return data.data[0]!.embedding;
}

const vector = (values: number[]) => `[${values.join(",")}]`;

export async function indexResume(interviewId: string, resumeText: string) {
  const chunks = resumeText.split(/\n\s*\n/).map((chunk) => chunk.trim()).filter(Boolean).slice(0, 30);
  const embeddings = await Promise.all(chunks.map(embed));
  await prisma.$transaction(chunks.map((content, index) => prisma.$executeRaw`
    INSERT INTO "ResumeChunk" ("id", "interviewId", "content", "chunkIndex", "embedding")
    VALUES (${crypto.randomUUID()}, ${interviewId}, ${content}, ${index}, ${vector(embeddings[index]!)}::vector)
  `));
}

export async function retrieveResumeContext(interviewId: string, query: string) {
  if (!process.env.OPENAI_KEY) return [];
  const queryEmbedding = await embed(query);
  const rows = await prisma.$queryRaw<Array<{ content: string }>>`
    SELECT "content" FROM "ResumeChunk" WHERE "interviewId" = ${interviewId}
    ORDER BY "embedding" <=> ${vector(queryEmbedding)}::vector LIMIT 5
  `;
  return rows.map((row) => row.content);
}
