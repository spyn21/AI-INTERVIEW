export interface KnowledgeItem {
  title: string;
  summary: string;
  tags: string[];
}

const knowledgeBase: KnowledgeItem[] = [
  {
    title: "RAG system design",
    summary:
      "Use retrieval augmented generation to ground prompts with relevant documents before generating an answer.",
    tags: ["rag", "retrieval", "llm"],
  },
  {
    title: "Prompt evaluation",
    summary:
      "Evaluate prompt quality with regression tests, golden datasets, and side-by-side comparisons.",
    tags: ["evaluation", "prompt", "testing"],
  },
  {
    title: "Observability for AI apps",
    summary:
      "Track latency, token usage, retries, and failures to make AI systems production-ready.",
    tags: ["observability", "monitoring", "production"],
  },
];

export function retrieveRelevantContext(query: string): KnowledgeItem[] {
  const normalized = query.toLowerCase();

  return knowledgeBase.filter((item) => {
    const haystack = `${item.title} ${item.summary} ${item.tags.join(" ")}`.toLowerCase();
    return haystack.includes(normalized) || item.tags.some((tag) => normalized.includes(tag));
  });
}
