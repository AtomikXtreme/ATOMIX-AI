import { Router } from "express";
import { eq, sql, count, sum } from "drizzle-orm";
import { db, chatsTable, messagesTable, filesTable, memoriesTable, agentsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// GET /api/analytics/summary
router.get("/summary", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);

    const [chatCount] = await db
      .select({ count: count() })
      .from(chatsTable)
      .where(eq(chatsTable.userId, userId));

    const [messageCount] = await db
      .select({ count: count() })
      .from(messagesTable)
      .where(
        sql`${messagesTable.chatId} IN (
          SELECT id FROM chats WHERE user_id = ${userId}
        )`,
      );

    const [tokenSum] = await db
      .select({ total: sum(messagesTable.tokensUsed) })
      .from(messagesTable)
      .where(
        sql`${messagesTable.chatId} IN (
          SELECT id FROM chats WHERE user_id = ${userId}
        )`,
      );

    const [fileCount] = await db
      .select({ count: count() })
      .from(filesTable)
      .where(eq(filesTable.userId, userId));

    const [memoryCount] = await db
      .select({ count: count() })
      .from(memoriesTable)
      .where(eq(memoriesTable.userId, userId));

    // Model usage breakdown
    const modelUsageRows = await db
      .select({
        model: messagesTable.model,
        count: count(),
        tokens: sum(messagesTable.tokensUsed),
      })
      .from(messagesTable)
      .where(
        sql`${messagesTable.chatId} IN (
          SELECT id FROM chats WHERE user_id = ${userId}
        ) AND ${messagesTable.role} = 'assistant' AND ${messagesTable.model} IS NOT NULL`,
      )
      .groupBy(messagesTable.model);

    const modelsUsed = modelUsageRows.map((r) => ({
      model: r.model ?? "unknown",
      count: Number(r.count),
      tokens: Number(r.tokens ?? 0),
    }));

    // Recent activity
    const recentChats = await db
      .select()
      .from(chatsTable)
      .where(eq(chatsTable.userId, userId))
      .orderBy(sql`${chatsTable.updatedAt} DESC`)
      .limit(5);

    const recentActivity = recentChats.map((c) => ({
      type: "chat",
      label: c.title,
      timestamp: c.updatedAt.toISOString(),
    }));

    res.json({
      totalChats: Number(chatCount.count),
      totalMessages: Number(messageCount.count),
      tokensUsed: Number(tokenSum.total ?? 0),
      filesUploaded: Number(fileCount.count),
      memoriesCount: Number(memoryCount.count),
      modelsUsed,
      recentActivity,
    });
  } catch (err) {
    logger.error({ err }, "Failed to get analytics summary");
    res.status(500).json({ error: "Failed to get analytics summary" });
  }
});

// GET /api/analytics/admin
router.get("/admin", requireAuth, async (req, res) => {
  try {
    const [totalChats] = await db.select({ count: count() }).from(chatsTable);
    const [totalMessages] = await db.select({ count: count() }).from(messagesTable);
    const [totalTokens] = await db.select({ total: sum(messagesTable.tokensUsed) }).from(messagesTable);

    const uniqueUsers = await db
      .selectDistinct({ userId: chatsTable.userId })
      .from(chatsTable);

    const modelUsageRows = await db
      .select({
        model: messagesTable.model,
        count: count(),
        tokens: sum(messagesTable.tokensUsed),
      })
      .from(messagesTable)
      .where(sql`${messagesTable.role} = 'assistant' AND ${messagesTable.model} IS NOT NULL`)
      .groupBy(messagesTable.model);

    res.json({
      totalUsers: uniqueUsers.length,
      activeUsers: uniqueUsers.length,
      totalChats: Number(totalChats.count),
      totalMessages: Number(totalMessages.count),
      totalTokens: Number(totalTokens.total ?? 0),
      errorCount: 0,
      topModels: modelUsageRows.map((r) => ({
        model: r.model ?? "unknown",
        count: Number(r.count),
        tokens: Number(r.tokens ?? 0),
      })),
    });
  } catch (err) {
    logger.error({ err }, "Failed to get admin analytics");
    res.status(500).json({ error: "Failed to get admin analytics" });
  }
});

export default router;
