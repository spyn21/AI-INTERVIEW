import WebSocket from "ws";
import { prisma } from "./db";
import { retrieveResumeContext } from "./resume";

export async function initSideband(callId: string, interviewId: string) {
    const url = "wss://api.openai.com/v1/realtime?call_id=" + callId;
    const ws = new WebSocket(url, {
        headers: {
            Authorization: "Bearer " + process.env.OPENAI_KEY,
        },
    });

    const interview = await prisma.interview.findFirst({
        where: {
            id: interviewId
        }
    })

    const metadata = interview?.githubMetadata as { resumeText?: string | null } | null;
    let resumeContext: string[] = [];
    try {
        resumeContext = await retrieveResumeContext(interviewId, "candidate projects experience skills achievements");
    } catch (error) {
        console.warn("Resume vector retrieval unavailable; using text fallback.", error);
    }
    if (resumeContext.length === 0 && metadata?.resumeText) {
        resumeContext = [metadata.resumeText.slice(0, 8000)];
    }

    ws.on("open", function open() {
        console.log("Connected to server.");
    
        // Send client events over the WebSocket once connected
        ws.send(
            JSON.stringify({
                type: "session.update",
                session: {
                    type: "realtime",
                    instructions: `You are supposed to interview this user on their computer science intellect. Ask around 2-3 questions based
                        on their experience. Base questions on this retrieved resume context: ${resumeContext.join("\n- ") || "No resume supplied."}. Ask specific project and technical follow-ups. Please use English only during the interview.
                        Here is everything about the users github, will give you a rough idea about what the user does - 
                        ## Github metadata
                        ${interview?.githubMetadata}
                    `,
                },
            })
        );
    });

    ws.on("message", async function incoming(message) {
        const parsedMessage = JSON.parse(message.toString());
        if (parsedMessage.type == "response.done") {
            let contents: {type: string, transcript: string}[] = [];

            parsedMessage.response.output.map((x: { content: { type: string, transcript: string }[] }) => contents = [...contents, ...x.content]);
            const assistantMessage = contents.filter(x => x.type === "output_audio").map(x => x.transcript).join(" ");
            await prisma.message.create({
                data: {
                    interviewId,
                    type: "Assistant",
                    message: assistantMessage
                }
            })
        }
    });
}


