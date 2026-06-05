import { Router } from "express";
import { eq, and, count } from "drizzle-orm";
import { db, foldersTable, chatsTable, insertFolderSchema } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// GET /api/folders
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const folders = await db
      .select()
      .from(foldersTable)
      .where(eq(foldersTable.userId, userId));

    const result = await Promise.all(
      folders.map(async (folder) => {
        const [chatCount] = await db
          .select({ count: count() })
          .from(chatsTable)
          .where(
            and(
              eq(chatsTable.userId, userId),
              eq(chatsTable.folderId, folder.id),
            ),
          );
        return {
          ...folder,
          chatCount: Number(chatCount.count),
        };
      }),
    );

    res.json(result);
  } catch (err) {
    logger.error({ err }, "Failed to list folders");
    res.status(500).json({ error: "Failed to list folders" });
  }
});

// POST /api/folders
router.post("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const parsed = insertFolderSchema.parse({ ...req.body, userId });
    const [folder] = await db.insert(foldersTable).values(parsed).returning();
    res.status(201).json({ ...folder, chatCount: 0 });
  } catch (err) {
    logger.error({ err }, "Failed to create folder");
    res.status(400).json({ error: "Failed to create folder" });
  }
});

// DELETE /api/folders/:id
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id);
    // Move chats out of folder
    await db
      .update(chatsTable)
      .set({ folderId: null })
      .where(and(eq(chatsTable.userId, userId), eq(chatsTable.folderId, id)));
    await db
      .delete(foldersTable)
      .where(and(eq(foldersTable.id, id), eq(foldersTable.userId, userId)));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete folder");
    res.status(500).json({ error: "Failed to delete folder" });
  }
});

export default router;
