import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, settingsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

async function getOrCreateSettings(userId: string) {
  const [existing] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.userId, userId));

  if (existing) return existing;

  const [created] = await db
    .insert(settingsTable)
    .values({ userId })
    .returning();

  return created;
}

// GET /api/settings
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const settings = await getOrCreateSettings(userId);
    res.json(settings);
  } catch (err) {
    logger.error({ err }, "Failed to get settings");
    res.status(500).json({ error: "Failed to get settings" });
  }
});

// PATCH /api/settings
router.patch("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    await getOrCreateSettings(userId); // ensure exists

    const allowed = [
      "theme",
      "defaultModel",
      "temperature",
      "maxTokens",
      "voiceEnabled",
      "memoryEnabled",
      "streamingEnabled",
      "language",
    ] as const;

    const updates: Partial<typeof settingsTable.$inferInsert> = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        (updates as Record<string, unknown>)[key] = req.body[key];
      }
    }

    const [settings] = await db
      .update(settingsTable)
      .set(updates)
      .where(eq(settingsTable.userId, userId))
      .returning();

    res.json(settings);
  } catch (err) {
    logger.error({ err }, "Failed to update settings");
    res.status(500).json({ error: "Failed to update settings" });
  }
});

export default router;
