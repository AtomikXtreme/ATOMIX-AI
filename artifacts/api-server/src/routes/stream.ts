import { Router, Request, Response } from "express";
import { eq, asc, desc } from "drizzle-orm";
import { db, chatsTable, messagesTable, memoriesTable, agentsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { getGroq } from "../lib/groq";
import { logger } from "../lib/logger";

const router = Router();

// POST /api/stream/chat
router.post("/chat", requireAuth, async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const { chatId, message, model, agentId, useMemory, systemPromptOverride } = req.body;

  if (!chatId || !message) {
    res.status(400).json({ error: "chatId and message are required" });
    return;
  }

  // Set SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    // Save user message
    const [userMsg] = await db
      .insert(messagesTable)
      .values({
        chatId: parseInt(chatId),
        role: "user",
        content: message,
        model: model || "llama-3.3-70b-versatile",
      })
      .returning();

    // Get conversation history (last 20 messages)
    const history = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.chatId, parseInt(chatId)))
      .orderBy(asc(messagesTable.createdAt));

    // Build system prompt — use override if provided, else default
    let systemPrompt = systemPromptOverride ||
      "You are ATOMIX AI, a highly capable and intelligent assistant. Be helpful, accurate, and concise.";

    // Add agent system prompt if specified (overrides everything else)
    if (agentId) {
      const [agent] = await db
        .select()
        .from(agentsTable)
        .where(eq(agentsTable.id, parseInt(agentId)));
      if (agent) {
        systemPrompt = agent.systemPrompt;
      }
    }

    // Add memories if enabled
    if (useMemory) {
      const memories = await db
        .select()
        .from(memoriesTable)
        .where(eq(memoriesTable.userId, userId))
        .orderBy(desc(memoriesTable.updatedAt))
        .limit(10);

      if (memories.length > 0) {
        const memoryContext = memories
          .map((m) => `[${m.type}]: ${m.content}`)
          .join("\n");
        systemPrompt += `\n\nUser memories and context:\n${memoryContext}`;
      }
    }

    // Build messages array
    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...history
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-20)
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
    ];

    // Stream from Groq
    const selectedModel = model || "llama-3.3-70b-versatile";
    let fullContent = "";
    let tokensUsed = 0;

    const stream = await getGroq().chat.completions.create({
      model: selectedModel,
      messages,
      max_tokens: 2048,
      temperature: 0.7,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || "";
      if (delta) {
        fullContent += delta;
        res.write(`data: ${JSON.stringify({ delta, done: false })}\n\n`);
      }
      const usage = (chunk as unknown as { usage?: { total_tokens?: number } }).usage;
      if (usage) {
        tokensUsed = usage.total_tokens ?? 0;
      }
    }

    // Save assistant message
    await db.insert(messagesTable).values({
      chatId: parseInt(chatId),
      role: "assistant",
      content: fullContent,
      model: selectedModel,
      tokensUsed,
    });

    // Update chat title if it's the first message
    const chat = await db
      .select()
      .from(chatsTable)
      .where(eq(chatsTable.id, parseInt(chatId)))
      .limit(1);

    if ((chat[0]?.title === "New Chat" || chat[0]?.title === "New Conversation") && message.length > 0) {
      // AI-generated smart title (fire-and-forget alongside memory extraction)
      try {
        const titleCompletion = await getGroq().chat.completions.create({
          model: "gemma2-9b-it",
          messages: [{
            role: "user",
            content: `Generate a short, punchy 3-5 word title for a chat conversation that starts with this message: "${message.slice(0, 200)}"

Rules:
- 3-5 words ONLY
- No quotes, no punctuation at the end
- Be specific and descriptive
- Good examples: "Python Script Debugging Help", "React State Management", "Career Pivot Advice", "Explaining Black Holes Simply"

Return ONLY the title, nothing else.`,
          }],
          max_tokens: 15,
          temperature: 0.6,
        });
        const aiTitle = titleCompletion.choices[0]?.message?.content
          ?.trim()
          .replace(/^["']|["']$/g, "")
          .slice(0, 60) ?? message.slice(0, 50);
        await db
          .update(chatsTable)
          .set({ title: aiTitle })
          .where(eq(chatsTable.id, parseInt(chatId)));
      } catch {
        // Fallback to truncated message
        const fallback = message.slice(0, 50) + (message.length > 50 ? "…" : "");
        await db.update(chatsTable).set({ title: fallback }).where(eq(chatsTable.id, parseInt(chatId)));
      }
    }

    res.write(`data: ${JSON.stringify({ done: true, tokensUsed, messageId: userMsg.id })}\n\n`);
    res.end();

    // Fire-and-forget: auto-extract memories from this exchange
    (async () => {
      try {
        const extractionPrompt = `You are a memory extraction assistant. Analyze this conversation exchange and extract 1-3 key facts about the USER (not the assistant) worth remembering for future conversations.

Focus ONLY on: user preferences, personal goals, projects, expertise level, tools they use, things they mentioned about themselves.

Return ONLY a valid JSON array of short strings (each under 100 chars). Example: ["User is building a mobile app with React Native","User prefers TypeScript over JavaScript"]

If there is nothing meaningful to remember about the user, return [].

User said: ${message}
Assistant replied: ${fullContent.slice(0, 600)}`;

        const extraction = await getGroq().chat.completions.create({
          model: "gemma2-9b-it",
          messages: [{ role: "user", content: extractionPrompt }],
          max_tokens: 250,
          temperature: 0.2,
        });

        const raw = extraction.choices[0]?.message?.content ?? "[]";
        const jsonMatch = raw.match(/\[[\s\S]*?\]/);
        if (jsonMatch) {
          const facts: string[] = JSON.parse(jsonMatch[0]);
          for (const fact of facts.slice(0, 3)) {
            if (typeof fact === "string" && fact.length > 8 && fact.length < 200) {
              await db.insert(memoriesTable).values({
                userId,
                content: fact,
                type: "auto",
                tags: "auto-generated",
              });
            }
          }
        }
      } catch {
        // Memory extraction is best-effort — never block the response
      }
    })();

  } catch (err) {
    logger.error({ err }, "Stream error");
    res.write(`data: ${JSON.stringify({ error: "Stream failed", done: true })}\n\n`);
    res.end();
  }
});

export default router;
