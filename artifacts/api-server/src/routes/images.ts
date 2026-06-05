import { Router } from "express";
import { eq, and } from "drizzle-orm";
import { db, generatedImagesTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// POST /api/images/generate
router.post("/generate", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { prompt, style, size } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "prompt is required" });
    }

    // Use a placeholder image service (real image generation requires image API)
    // In production, integrate with Stability AI, DALL-E, or similar
    const width = size === "1024x1792" ? 1024 : size === "1792x1024" ? 1792 : 1024;
    const height = size === "1024x1792" ? 1792 : size === "1792x1024" ? 1024 : 1024;
    const seed = Math.floor(Math.random() * 1000000);
    const imageUrl = `https://picsum.photos/seed/${seed}/${width}/${height}`;

    const [image] = await db
      .insert(generatedImagesTable)
      .values({
        userId,
        prompt,
        url: imageUrl,
        style: style ?? null,
        size: size ?? "1024x1024",
      })
      .returning();

    res.json(image);
  } catch (err) {
    logger.error({ err }, "Failed to generate image");
    res.status(500).json({ error: "Failed to generate image" });
  }
});

// GET /api/images
router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const images = await db
      .select()
      .from(generatedImagesTable)
      .where(eq(generatedImagesTable.userId, userId));
    res.json(images.reverse());
  } catch (err) {
    logger.error({ err }, "Failed to list images");
    res.status(500).json({ error: "Failed to list images" });
  }
});

// DELETE /api/images/:id
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const id = parseInt(req.params.id);
    await db
      .delete(generatedImagesTable)
      .where(and(eq(generatedImagesTable.id, id), eq(generatedImagesTable.userId, userId)));
    res.status(204).send();
  } catch (err) {
    logger.error({ err }, "Failed to delete image");
    res.status(500).json({ error: "Failed to delete image" });
  }
});

export default router;
