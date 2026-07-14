import z from "zod";

export const PreInterviewBody = z.object({
    github: z.string(),
    resumeText: z.string().trim().min(40).max(50000).optional()
})