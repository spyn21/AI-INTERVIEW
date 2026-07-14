import { describe, expect, test } from "bun:test";
import { retrieveRelevantContext } from "./knowledge";

describe("retrieveRelevantContext", () => {
  test("returns RAG and evaluation topics for AI engineering prompts", () => {
    const context = retrieveRelevantContext("I want to build a RAG assistant with prompt evals and observability");

    expect(context.length).toBeGreaterThan(0);
    expect(context.some((item) => item.title.toLowerCase().includes("rag"))).toBe(true);
    expect(context.some((item) => item.title.toLowerCase().includes("eval"))).toBe(true);
  });
});
