import { Router } from "express";
import { eq, and } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, filesTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

const uploadsDir = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, cb) => {
    cb(null, Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/markdown"];
    if (allowed.includes(file.mimetype) || file.originalname.endsWith(".md")) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, TXT, and Markdown files are allowed"));
    }
  },
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const files = await db.select().from(filesTable).where(eq(filesTable.userId, userId));
    res.json(files.map((f) => ({
      id: f.id, filename: f.filename, mimeType: f.mimeType,
      sizeBytes: f.sizeBytes, status: f.status, chunkCount: f.chunkCount, createdAt: f.createdAt,
    })));
  } catch (err) {
    logger.error({ err }, "Failed to list files");
    res.status(500).json({ error: "Failed to list files" });
  }
});

router.post("/upload", requireAuth, upload.single("file"), async (req, res) => {
  try {
    const userId = getUserId(req);
    const file = req.file;
    if (!file) { res.status(400).json({ error: "No file uploaded" }); return; }

    const [record] = await db.insert(filesTable).values({
      userId, filename: file.originalname, mimeType: file.mimetype,
      sizeBytes: file.size, filePath: file.path, status: "ready", content: null, chunkCount: 1,
    }).returning();

    if (file.mimetype === "text/plain" || file.originalname.endsWith(".md") || file.originalname.endsWith(".txt")) {
      try {
        const content = fs.readFileSync(file.path, "utf-8");
        await db.update(filesTable).set({ content, status: "ready", chunkCount: Math.ceil(content.length / 1000) }).where(eq(filesTable.id, record.id));
      } catch {}
    }

    res.status(201).json({
      id: record.id, filename: record.filename, mimeType: record.mimeType,
      sizeBytes: record.sizeBytes, status: record.status, chunkCount: record.chunkCount, createdAt: record.createdAt,
    });
  } catch (err) {
    logger.error({ err }, "Failed to upload file");
    res.status(500).json({ error: "Failed to upload file" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id as string);
    const [file] = await db.select().from(filesTable).where(and(eq(filesTable.id, id), eq(filesTable.userId, userId)));
    if (!file) { res.status(404).json({ error: "File not found" }); return; }
    try { if (file.filePath && fs.existsSync(file.filePath)) fs.unlinkSync(file.filePath); } catch {}
    await db.delete(filesTable).where(eq(filesTable.id, id));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete file");
    res.status(500).json({ error: "Failed to delete file" });
  }
});

router.post("/search", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { query, fileIds, limit = 5 } = req.body;
    let files = await db.select().from(filesTable).where(eq(filesTable.userId, userId));
    if (fileIds && Array.isArray(fileIds) && fileIds.length > 0) {
      files = files.filter((f) => fileIds.includes(f.id));
    }
    const results = [];
    for (const file of files) {
      if (file.content) {
        const contentLower = file.content.toLowerCase();
        const queryLower = (query as string).toLowerCase();
        if (contentLower.includes(queryLower)) {
          const idx = contentLower.indexOf(queryLower);
          const start = Math.max(0, idx - 200);
          const end = Math.min(file.content.length, idx + 500);
          results.push({ fileId: file.id, filename: file.filename, chunk: file.content.slice(start, end), score: 0.9 });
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
