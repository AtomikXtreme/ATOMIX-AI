import { Router } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, chatsTable, messagesTable, insertChatSchema } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { search, pinned, folderId } = req.query;

    const chats = await db
      .select()
      .from(chatsTable)
      .where(eq(chatsTable.userId, userId))
      .orderBy(desc(chatsTable.updatedAt));

    const chatIds = chats.map((c) => c.id);
    const messageCounts: Record<number, { count: number; last: string | null }> = {};
    for (const chatId of chatIds) {
      const msgs = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.chatId, chatId))
        .orderBy(desc(messagesTable.createdAt));
      messageCounts[chatId] = { count: msgs.length, last: msgs[0]?.content?.slice(0, 100) ?? null };
    }

    let filtered = chats;
    if (search && typeof search === "string") {
      filtered = filtered.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()));
    }
    if (pinned === "true") filtered = filtered.filter((c) => c.pinned);
    if (folderId) {
      const fid = parseInt(folderId as string);
      filtered = filtered.filter((c) => c.folderId === fid);
    }

    res.json(filtered.map((chat) => ({
      ...chat,
      messageCount: messageCounts[chat.id]?.count ?? 0,
      lastMessage: messageCounts[chat.id]?.last ?? null,
    })));
  } catch (err) {
    logger.error({ err }, "Failed to list chats");
    res.status(500).json({ error: "Failed to list chats" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const parsed = insertChatSchema.parse({ ...req.body, userId });
    const [chat] = await db.insert(chatsTable).values(parsed).returning();
    res.status(201).json({ ...chat, messageCount: 0, lastMessage: null });
  } catch (err) {
    logger.error({ err }, "Failed to create chat");
    res.status(400).json({ error: "Failed to create chat" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id as string);
    const [chat] = await db
      .select()
      .from(chatsTable)
      .where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId)));
    if (!chat) { res.status(404).json({ error: "Chat not found" }); return; }
    const msgs = await db.select().from(messagesTable).where(eq(messagesTable.chatId, id)).orderBy(desc(messagesTable.createdAt));
    res.json({ ...chat, messageCount: msgs.length, lastMessage: msgs[0]?.content?.slice(0, 100) ?? null });
  } catch (err) {
    logger.error({ err }, "Failed to get chat");
    res.status(500).json({ error: "Failed to get chat" });
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id as string);
    const { title, model, folderId } = req.body;
    const updates: Partial<typeof chatsTable.$inferInsert> = {};
    if (title !== undefined) updates.title = title;
    if (model !== undefined) updates.model = model;
    if (folderId !== undefined) updates.folderId = folderId;
    const [chat] = await db.update(chatsTable).set(updates).where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId))).returning();
    if (!chat) { res.status(404).json({ error: "Chat not found" }); return; }
    res.json({ ...chat, messageCount: 0, lastMessage: null });
  } catch (err) {
    logger.error({ err }, "Failed to update chat");
    res.status(500).json({ error: "Failed to update chat" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id as string);
    await db.delete(messagesTable).where(eq(messagesTable.chatId, id));
    await db.delete(chatsTable).where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId)));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete chat");
    res.status(500).json({ error: "Failed to delete chat" });
  }
});

router.patch("/:id/pin", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id as string);
    const { pinned } = req.body;
    const [chat] = await db.update(chatsTable).set({ pinned: !!pinned }).where(and(eq(chatsTable.id, id), eq(chatsTable.userId, userId))).returning();
    if (!chat) { res.status(404).json({ error: "Chat not found" }); return; }
    res.json({ ...chat, messageCount: 0, lastMessage: null });
  } catch (err) {
    logger.error({ err }, "Failed to pin chat");
    res.status(500).json({ error: "Failed to pin chat" });
  }
});

export default router;
