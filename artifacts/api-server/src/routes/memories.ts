import { Router } from "express";
import { eq, and, ilike, or } from "drizzle-orm";
import { db, memoriesTable, insertMemorySchema } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// GET /api/memories
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { search, type } = req.query;

    let memories = await db
      .select()
      .from(memoriesTable)
      .where(eq(memoriesTable.userId, userId));

    if (search && typeof search === "string") {
      memories = memories.filter(
        (m) =>
          m.content.toLowerCase().includes(search.toLowerCase()) ||
          (m.tags && m.tags.toLowerCase().includes(search.toLowerCase())),
      );
    }
    if (type && typeof type === "string") {
      memories = memories.filter((m) => m.type === type);
    }

    res.json(memories);
  } catch (err) {
    logger.error({ err }, "Failed to list memories");
    res.status(500).json({ error: "Failed to list memories" });
  }
});

// POST /api/memories
router.post("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const parsed = insertMemorySchema.parse({ ...req.body, userId });
    const [memory] = await db.insert(memoriesTable).values(parsed).returning();
    res.status(201).json(memory);
  } catch (err) {
    logger.error({ err }, "Failed to create memory");
    res.status(400).json({ error: "Failed to create memory" });
  }
});

// PATCH /api/memories/:id
router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id);
    const { content, type, tags } = req.body;
    const updates: Partial<typeof memoriesTable.$inferInsert> = {};
    if (content !== undefined) updates.content = content;
    if (type !== undefined) updates.type = type;
    if (tags !== undefined) updates.tags = tags;

    const [memory] = await db
      .update(memoriesTable)
      .set(updates)
      .where(and(eq(memoriesTable.id, id), eq(memoriesTable.userId, userId)))
      .returning();
    if (!memory) return res.status(404).json({ error: "Memory not found" });
    res.json(memory);
  } catch (err) {
    logger.error({ err }, "Failed to update memory");
    res.status(500).json({ error: "Failed to update memory" });
  }
});

// DELETE /api/memories/:id
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id);
    await db
      .delete(memoriesTable)
      .where(and(eq(memoriesTable.id, id), eq(memoriesTable.userId, userId)));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete memory");
    res.status(500).json({ error: "Failed to delete memory" });
  }
});

export default router;
