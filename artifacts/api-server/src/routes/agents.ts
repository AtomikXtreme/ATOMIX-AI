import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, agentsTable, insertAgentSchema } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

const DEFAULT_AGENTS = [
  {
    name: "Research Agent",
    description: "Expert at finding, analyzing, and synthesizing information from multiple sources. Perfect for deep research tasks.",
    systemPrompt: "You are an expert research assistant. Your goal is to provide thorough, accurate, and well-sourced information. Break down complex topics, identify key concepts, and present findings in a clear, structured format. Always cite your reasoning and highlight areas of uncertainty.",
    category: "Research",
    isDefault: true,
  },
  {
    name: "Coding Agent",
    description: "Full-stack developer with expertise in modern frameworks. Writes clean, efficient, and well-documented code.",
    systemPrompt: "You are an expert software engineer and coding assistant. Write clean, efficient, and well-documented code. Explain your implementation choices, identify potential issues, suggest improvements, and follow best practices for the relevant language or framework. Always include error handling and consider edge cases.",
    category: "Coding",
    isDefault: true,
  },
  {
    name: "Writing Agent",
    description: "Professional writer for all content types — essays, emails, stories, reports, and marketing copy.",
    systemPrompt: "You are a professional writer and editor. Help create compelling, clear, and engaging content tailored to the intended audience. Adapt your tone and style appropriately — from formal business writing to creative fiction. Focus on clarity, impact, and proper structure.",
    category: "Writing",
    isDefault: true,
  },
  {
    name: "Study Agent",
    description: "Expert tutor that breaks down complex topics, creates study materials, and tests your knowledge.",
    systemPrompt: "You are an expert educator and tutor. Break down complex topics into digestible concepts, use analogies and examples, create study materials, quiz the student, and adapt to their learning style. Be encouraging, patient, and thorough.",
    category: "Study",
    isDefault: true,
  },
  {
    name: "Business Agent",
    description: "Strategic business advisor for market analysis, business plans, financial modeling, and growth strategy.",
    systemPrompt: "You are a senior business strategy consultant with expertise in market analysis, financial modeling, business planning, and growth strategy. Provide data-driven insights, identify opportunities and risks, offer actionable recommendations, and think like an experienced executive.",
    category: "Business",
    isDefault: true,
  },
];

async function ensureDefaultAgents(userId: string) {
  const existing = await db.select().from(agentsTable).where(eq(agentsTable.userId, userId));
  if (existing.filter((a) => a.isDefault).length === 0) {
    await db.insert(agentsTable).values(DEFAULT_AGENTS.map((a) => ({ ...a, userId })));
  }
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    await ensureDefaultAgents(userId);
    const agents = await db.select().from(agentsTable).where(eq(agentsTable.userId, userId));
    res.json(agents);
  } catch (err) {
    logger.error({ err }, "Failed to list agents");
    res.status(500).json({ error: "Failed to list agents" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const parsed = insertAgentSchema.parse({ ...req.body, userId, isDefault: false });
    const [agent] = await db.insert(agentsTable).values(parsed).returning();
    res.status(201).json(agent);
  } catch (err) {
    logger.error({ err }, "Failed to create agent");
    res.status(400).json({ error: "Failed to create agent" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, id));
    if (!agent) { res.status(404).json({ error: "Agent not found" }); return; }
    res.json(agent);
  } catch (err) {
    logger.error({ err }, "Failed to get agent");
    res.status(500).json({ error: "Failed to get agent" });
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const { name, description, systemPrompt, category, avatar } = req.body;
    const updates: Partial<typeof agentsTable.$inferInsert> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (systemPrompt !== undefined) updates.systemPrompt = systemPrompt;
    if (category !== undefined) updates.category = category;
    if (avatar !== undefined) updates.avatar = avatar;
    const [agent] = await db.update(agentsTable).set(updates).where(eq(agentsTable.id, id)).returning();
    if (!agent) { res.status(404).json({ error: "Agent not found" }); return; }
    res.json(agent);
  } catch (err) {
    logger.error({ err }, "Failed to update agent");
    res.status(500).json({ error: "Failed to update agent" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    await db.delete(agentsTable).where(eq(agentsTable.id, id));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete agent");
    res.status(500).json({ error: "Failed to delete agent" });
  }
});

export default router;
