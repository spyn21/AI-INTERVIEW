import "dotenv/config";
import express from "express";
import { PreInterviewBody } from "./types";
import { scrapeGithub } from "./scrapers/github";
import cors from "cors";
import { prisma } from "./db";
import { initSideband } from "./sideband";
import { calculateResult } from "./result";
import { retrieveRelevantContext } from "./knowledge";
import { indexResume } from "./resume";

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.text({ type: ["application/sdp", "text/plain"] }));

app.post("/api/v1/pre-interview", async (req, res) => { 
    const { success, data } = PreInterviewBody.safeParse(req.body) ;

    if (!success) {
        res.status(411).json({
            message: "Incorrect body"
        });
        return 
    }

    const rawGithub = data.github.trim();
    const githubPath = rawGithub
        .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
        .replace(/\?.*$/, "")
        .replace(/#.*$/, "")
        .replace(/\/$/, "");

    const githubUsername = githubPath.split("/")[0] || rawGithub;
    if (!githubUsername) {
        res.status(400).json({ message: "Please provide a GitHub username or profile URL." });
        return;
    }

    let githubData: unknown = [];
    try {
      githubData = await scrapeGithub(githubUsername);
    } catch (error) {
      console.warn("GitHub profile lookup failed; continuing without it.", error);
    }

    const interview = await prisma.interview.create({
        data: {
            githubMetadata: { github: githubData, resumeText: data.resumeText ?? null },
            status: "Pre"
        }
    })

    if (data.resumeText) {
      try {
        await indexResume(interview.id, data.resumeText);
      } catch (error) {
        console.warn("Resume vector indexing unavailable; using resume text fallback.", error);
      }
    }

    res.json({ id: interview.id });
})

app.get("/api/v1/health", (_req, res) => {
  res.json({ ok: true, openaiConfigured: Boolean(process.env.OPENAI_KEY), geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.get("/api/v1/ai-profile", (_req, res) => {
  res.json({
    profile: "AI Engineer",
    focusAreas: [
      "RAG and knowledge retrieval",
      "Prompt engineering and evaluation",
      "Observability and production readiness",
    ],
  });
});

app.get("/api/v1/knowledge", (req, res) => {
  const query = typeof req.query.query === "string" ? req.query.query : "AI engineer";
  const items = retrieveRelevantContext(query);

  res.json({
    query,
    items,
  });
});

app.post("/api/v1/session/:interviewId", async (req, res) => {
    if (!process.env.OPENAI_KEY) {
      res.status(500).json({ error: "OPENAI_KEY is not configured." });
      return;
    }

    const interview = await prisma.interview.findUnique({
      where: { id: req.params.interviewId },
    });

    if (!interview) {
      res.status(404).json({ error: "Interview not found." });
      return;
    }

    const sessionConfig = JSON.stringify({
        type: "realtime",
        model: "gpt-realtime",
        audio: { output: { voice: "marin" } },
    });

    const fd = new FormData();
    fd.set("sdp", req.body);
    fd.set("session", sessionConfig);
  
    try {
      const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_KEY}`,
          "OpenAI-Safety-Identifier": "hashed-user-id",
        },
        body: fd,
      });

      if (!sdpResponse.ok) {
        const errorText = await sdpResponse.text();
        console.error("SDP token generation failed:", errorText);
        res.status(500).json({ error: "Failed to generate realtime session token." });
        return;
      }

      const location = sdpResponse.headers.get("Location");
      const callId = location?.split("/").pop()!;
      console.log(callId);
      const sdp = await sdpResponse.text();
      res.send(sdp);

      await prisma.interview.updateMany({
        where: {
          id: req.params.interviewId,
          status: { not: "Done" },
        },
        data: {
          status: "InProgress",
        },
      });

      initSideband(callId, req.params.interviewId);
    } catch (error) {
      console.error("Token generation error:", error);
      res.status(500).json({ error: "Failed to generate token" });
    }

});

app.post("/api/v1/session/user/response/:interviewId", async (req, res) => {
  const { message } = req.body;
  await prisma.message.create({
    data: {
        interviewId: req.params.interviewId!,
        type: "User",
        message: message
    }
  });

  res.json({message: "Message saved"});
})

app.get("/api/v1/result/:interviewId", async (req, res) => {
  const interview = await prisma.interview.findFirst({
    where: {
      id: req.params.interviewId
    },
    include: {
      conversations: true
    }
  })

  if (!interview) {
    res.status(411).json({
      message: "Interview not found"
    })
    return 
  }

  const payload = {
    score: interview?.score,
    feedback: interview?.feedback,
    transcript: interview?.conversations.map((c) => ({
      type: c.type,
      content: c.message,
      createdAt: c.createdAt,
    })),
    status: interview.status,
  };

  res.json(payload);

  if (interview.status !== "Done") {
    const result = await calculateResult(interview.conversations);

    await prisma.interview.updateMany({
      where: {
        id: req.params.interviewId,
        status: { not: "Done" },
      },
      data: {
        status: "Done",
        feedback: result.feedback,
        score: result.score,
      },
    });
  }
})

app.listen(3001);
