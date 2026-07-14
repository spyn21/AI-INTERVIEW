CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE "ResumeChunk" (
  "id" TEXT NOT NULL,
  "interviewId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "embedding" vector(1536),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ResumeChunk_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "ResumeChunk" ADD CONSTRAINT "ResumeChunk_interviewId_fkey" FOREIGN KEY ("interviewId") REFERENCES "Interview"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "ResumeChunk_interviewId_idx" ON "ResumeChunk" ("interviewId");