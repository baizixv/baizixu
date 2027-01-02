import { defineCollection, z } from "astro:content";

const entries = defineCollection({
  type: "content",
  schema: z.object({
    kind: z.enum(["article", "journal", "zhihu", "idea", "idea-version", "project", "tool", "game", "bookmark", "media"]),
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    minutes: z.string().optional(),
    tag: z.string().optional(),
    color: z.enum(["blue", "yellow", "pink", "green"]).optional(),
    featured: z.boolean().default(false),
    progress: z.number().min(0).max(100).optional(),
    status: z.string().optional(),
    version: z.string().optional(),
    versionLabel: z.string().optional(),
    idea: z.string().optional(),
    wordCount: z.number().int().positive().optional(),
    mediaType: z.enum(["book", "screen", "music", "game"]).optional(),
    creator: z.string().optional(),
    author: z.string().optional(),
    originalTitle: z.string().optional(),
    year: z.number().int().optional(),
    rating: z.number().min(0).max(5).optional(),
    label: z.string().optional(),
    category: z.string().optional(),
    url: z.string().optional(),
    inviteCode: z.string().optional(),
    inviteUrl: z.string().optional(),
    storeUrl: z.string().optional(),
    demoUrl: z.string().optional(),
    area: z.enum(["tiny", "standalone"]).optional(),
    image: z.string().optional(),
    icon: z.enum(["layers", "type", "github", "book-open"]).optional(),
    visual: z
      .enum([
        "tiny",
        "extension",
        "benchmark",
        "chicken",
        "wealth",
        "ogden",
        "lottery",
        "clothes",
        "showpage",
        "snake",
        "wheel",
      ])
      .optional(),
  }),
});

const entriesEn = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    description: z.string(),
    label: z.string().optional(),
    category: z.string().optional(),
    tag: z.string().optional(),
    status: z.string().optional(),
    creator: z.string().optional(),
    author: z.string().optional(),
    versionLabel: z.string().optional(),
  }),
});

export const collections = { entries, entriesEn };
