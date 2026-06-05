import { Router } from "express";
import { eq, asc } from "drizzle-orm";
import { db, messagesTable, insertMessageSchema } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router({ mergeParams: true });

// GET /api/chats/:chatId/messages
router.get("/", requireAuth, async (req, res) => {
  try {
    const chatId = parseInt(req.params.chatId);
    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.chatId, chatId))
      .orderBy(asc(messagesTable.createdAt));
    res.json(messages);
  } catch (err) {
    logger.error({ err }, "Failed to list messages");
    res.status(500).json({ error: "Failed to list messages" });
  }
});

// POST /api/chats/:chatId/messages
router.post("/", requireAuth, async (req, res) => {
  try {
    const chatId = parseInt(req.params.chatId);
    const parsed = insertMessageSchema.parse({ ...req.body, chatId });
    const [message] = await db.insert(messagesTable).values(parsed).returning();
    res.status(201).json(message);
  } catch (err) {
    logger.error({ err }, "Failed to create message");
    res.status(400).json({ error: "Failed to create message" });
  }
});

export default router;
