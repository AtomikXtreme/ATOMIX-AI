import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, messagesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    const { content } = req.body;
    const [message] = await db.update(messagesTable).set({ content }).where(eq(messagesTable.id, id)).returning();
    if (!message) { res.status(404).json({ error: "Message not found" }); return; }
    res.json(message);
  } catch (err) {
    logger.error({ err }, "Failed to update message");
    res.status(500).json({ error: "Failed to update message" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    await db.delete(messagesTable).where(eq(messagesTable.id, id));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete message");
    res.status(500).json({ error: "Failed to delete message" });
  }
});

export default router;
