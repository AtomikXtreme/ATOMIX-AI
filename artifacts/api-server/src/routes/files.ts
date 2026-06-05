import { Router } from "express";
import { eq, and } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, filesTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
      "text/markdown",
    ];
    if (allowed.includes(file.mimetype) || file.originalname.endsWith(".md")) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, TXT, and Markdown files are allowed"));
    }
  },
});

// GET /api/files
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const files = await db
      .select()
      .from(filesTable)
      .where(eq(filesTable.userId, userId));

    res.json(
      files.map((f) => ({
        id: f.id,
        filename: f.filename,
        mimeType: f.mimeType,
        sizeBytes: f.sizeBytes,
        status: f.status,
        chunkCount: f.chunkCount,
        createdAt: f.createdAt,
      })),
    );
  } catch (err) {
    logger.error({ err }, "Failed to list files");
    res.status(500).json({ error: "Failed to list files" });
  }
});

// POST /api/files/upload (handled directly, not via codegen)
router.post("/upload", requireAuth, upload.single("file"), async (req, res) => {
  try {
    const userId = getUserId(req);
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const [record] = await db
      .insert(filesTable)
      .values({
        userId,
        filename: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        filePath: file.path,
        status: "ready",
        content: null,
        chunkCount: 1,
      })
      .returning();

    // Simple text extraction for txt/md files
    if (
      file.mimetype === "text/plain" ||
      file.originalname.endsWith(".md") ||
      file.originalname.endsWith(".txt")
    ) {
      try {
        const content = fs.readFileSync(file.path, "utf-8");
        await db
          .update(filesTable)
          .set({ content, status: "ready", chunkCount: Math.ceil(content.length / 1000) })
          .where(eq(filesTable.id, record.id));
      } catch {}
    }

    res.status(201).json({
      id: record.id,
      filename: record.filename,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes,
      status: record.status,
      chunkCount: record.chunkCount,
      createdAt: record.createdAt,
    });
  } catch (err) {
    logger.error({ err }, "Failed to upload file");
    res.status(500).json({ error: "Failed to upload file" });
  }
});

// DELETE /api/files/:id
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id);
    const [file] = await db
      .select()
      .from(filesTable)
      .where(and(eq(filesTable.id, id), eq(filesTable.userId, userId)));
    if (!file) return res.status(404).json({ error: "File not found" });

    // Delete physical file
    try {
      if (file.filePath && fs.existsSync(file.filePath)) {
        fs.unlinkSync(file.filePath);
      }
    } catch {}

    await db.delete(filesTable).where(eq(filesTable.id, id));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete file");
    res.status(500).json({ error: "Failed to delete file" });
  }
});

// POST /api/files/search
router.post("/search", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { query, fileIds, limit = 5 } = req.body;

    let files = await db
      .select()
      .from(filesTable)
      .where(eq(filesTable.userId, userId));

    if (fileIds && Array.isArray(fileIds) && fileIds.length > 0) {
      files = files.filter((f) => fileIds.includes(f.id));
    }

    const results = [];
    for (const file of files) {
      if (file.content) {
        const contentLower = file.content.toLowerCase();
        const queryLower = query.toLowerCase();
        if (contentLower.includes(queryLower)) {
          const idx = contentLower.indexOf(queryLower);
          const start = Math.max(0, idx - 200);
          const end = Math.min(file.content.length, idx + 500);
          results.push({
            fileId: file.id,
            filename: file.filename,
            chunk: file.content.slice(start, end),
            score: 0.9,
          });
        }
      }
    }

    res.json({ results: results.slice(0, limit) });
  } catch (err) {
    logger.error({ err }, "Failed to search files");
    res.status(500).json({ error: "Failed to search files" });
  }
});

export default router;
