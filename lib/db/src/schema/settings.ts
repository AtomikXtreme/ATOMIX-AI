import { pgTable, text, serial, real, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  theme: text("theme").notNull().default("dark"),
  defaultModel: text("default_model").notNull().default("llama-3.3-70b-versatile"),
  temperature: real("temperature").notNull().default(0.7),
  maxTokens: integer("max_tokens").notNull().default(2048),
  voiceEnabled: boolean("voice_enabled").notNull().default(false),
  memoryEnabled: boolean("memory_enabled").notNull().default(true),
  streamingEnabled: boolean("streaming_enabled").notNull().default(true),
  language: text("language").notNull().default("en"),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
