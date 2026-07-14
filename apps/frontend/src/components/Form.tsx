import { useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { toast } from "sonner";
import axios from "axios";
import { BACKEND_URL } from "@/lib/config";
import { useNavigate } from "react-router";
import { ArrowRight, FileText, Github, Loader2, Mic, Upload } from "lucide-react";
import { Textarea } from "../components/ui/textarea";

export function Form() {
    const [github, setGithub] = useState("");
    const [resumeText, setResumeText] = useState("");
    const [resumeName, setResumeName] = useState("");
    const [loading, setLoading] = useState(false);
    const [conceptQuery, setConceptQuery] = useState("RAG assistant");
    const [knowledgeResults, setKnowledgeResults] = useState<{ title: string; summary: string; tags: string[] }[]>([]);
    const [knowledgeLoading, setKnowledgeLoading] = useState(false);
    const navigate = useNavigate();

    async function onSubmit() {
        if (!github.trim()) {
            toast("Please provide a valid GitHub URL");
            return;
        }

        setLoading(true);
        try {
            const response = await axios.post(`${BACKEND_URL}/api/v1/pre-interview`, {
                github: github.trim(),
                resumeText: resumeText.trim() || undefined,
            });
            navigate(`/interview/${response.data.id}`);
        } catch (e) {
            toast("Something went wrong starting your interview. Please try again.");
            setLoading(false);
        }
    }

    async function onResumeSelected(file?: File) {
        if (!file) return;
        if (file.size > 1024 * 1024) {
            toast("Please upload a resume smaller than 1 MB.");
            return;
        }
        if (!(file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name))) {
            toast("Upload a .txt or .md resume, or paste its text below.");
            return;
        }
        setResumeText(await file.text());
        setResumeName(file.name);
    }
    async function onKnowledgeSearch() {
        if (!conceptQuery.trim()) {
            toast("Please enter a topic to explore");
            return;
        }

        setKnowledgeLoading(true);
        try {
            const response = await axios.get(`${BACKEND_URL}/api/v1/knowledge`, {
                params: { query: conceptQuery.trim() },
            });
            setKnowledgeResults(response.data.items);
        } catch (e) {
            toast("Unable to load AI engineering knowledge right now.");
        } finally {
            setKnowledgeLoading(false);
        }
    }

    return (
        <main className="flex h-screen w-screen items-center justify-center overflow-hidden px-6">
            <div className="flex w-full max-w-xl flex-col items-center text-center">
                <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                    <Mic className="size-3.5 text-primary" />
                    AI Engineer profile • RAG • Prompt evals
                </span>

                <h1 className="bg-gradient-to-b from-foreground to-foreground/60 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
                    AI Engineer Interview Studio
                </h1>
                <p className="mt-4 max-w-md text-balance text-base text-muted-foreground">
                    Simulate an AI engineering interview around retrieval systems, prompt design,
                    and production-ready evaluation workflows.
                </p>

                <div className="mt-10 w-full">
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-card/60 p-2 shadow-sm backdrop-blur focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30">
                        <div className="flex items-center pl-2 text-muted-foreground">
                            <Github className="size-5" />
                        </div>
                        <Input
                            value={github}
                            placeholder="https://github.com/your-username"
                            onChange={(e) => setGithub(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && !loading && onSubmit()}
                            disabled={loading}
                            className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                        />
                        <Button
                            disabled={loading}
                            onClick={onSubmit}
                            size="lg"
                            className="shrink-0 gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Starting
                                </>
                            ) : (
                                <>
                                    Start interview
                                    <ArrowRight className="size-4" />
                                </>
                            )}
                        </Button>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                        We'll ask for microphone access once your interview begins.
                    </p>
                </div>

                <div className="mt-5 w-full rounded-xl border border-border bg-card/60 p-4 text-left shadow-sm backdrop-blur">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="flex items-center gap-2 text-sm font-semibold"><FileText className="size-4 text-primary" /> Tailor questions to your resume</p>
                            <p className="mt-1 text-xs text-muted-foreground">Upload a text resume or paste its contents.</p>
                        </div>
                        <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-md border border-input px-3 py-2 text-sm font-medium hover:bg-accent">
                            <Upload className="size-4" /> Upload
                            <input type="file" accept=".txt,.md,text/plain,text/markdown" className="sr-only" onChange={(event) => onResumeSelected(event.target.files?.[0])} />
                        </label>
                    </div>
                    {resumeName && <p className="mt-3 text-xs text-primary">Using {resumeName}</p>}
                    <Textarea value={resumeText} onChange={(event) => { setResumeText(event.target.value); setResumeName(""); }} placeholder="Paste your resume text here (optional)" className="mt-3 min-h-24 resize-y" disabled={loading} />
                </div>
                <div className="mt-8 w-full rounded-2xl border border-border bg-card/70 p-5 text-left shadow-sm backdrop-blur">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-semibold">Explore AI engineering concepts</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Try a topic like RAG, prompt evals, or observability.
                            </p>
                        </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <Input
                            value={conceptQuery}
                            onChange={(e) => setConceptQuery(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && onKnowledgeSearch()}
                            placeholder="RAG assistant"
                            className="flex-1"
                        />
                        <Button onClick={onKnowledgeSearch} disabled={knowledgeLoading} className="sm:w-auto">
                            {knowledgeLoading ? "Loading..." : "Explore"}
                        </Button>
                    </div>

                    <div className="mt-4 space-y-3">
                        {knowledgeResults.length === 0 && !knowledgeLoading && (
                            <p className="text-sm text-muted-foreground">
                                Search for a concept to see AI-engineer-focused guidance.
                            </p>
                        )}
                        {knowledgeResults.map((item) => (
                            <div key={item.title} className="rounded-xl border border-border/70 bg-background/60 p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-medium">{item.title}</p>
                                    {item.tags.map((tag) => (
                                        <span key={tag} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                                <p className="mt-2 text-sm text-muted-foreground">{item.summary}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
}
