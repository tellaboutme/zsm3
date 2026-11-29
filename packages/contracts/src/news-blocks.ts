import { z } from "zod";

import { blockSchema, plainText, type Block } from "./rich-text.ts";

const line = (max: number): z.ZodString => z.string().trim().min(1).max(max);
const optionalLine = (max: number): z.ZodString => z.string().trim().max(max);

export const NEWS_LAYOUTS = ["relacja", "wyniki", "spotkanie", "komunikat"] as const;

export const newsLayoutSchema = z.enum(NEWS_LAYOUTS);

export const PHOTO_FOCUS = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"] as const;

export const photoFocusSchema = z.enum(PHOTO_FOCUS);

export const PHOTO_SIZES = ["column", "wide", "pair"] as const;

export const newsPhotoSchema = z.strictObject({
  photoId: z.uuid(),
  focus: photoFocusSchema,
  caption: line(300).optional(),
  credit: line(120).optional(),
});

export const resultsBlockSchema = z.strictObject({
  type: z.literal("results"),
  caption: line(200),
  team: z.boolean(),
  rows: z
    .array(z.tuple([line(40), line(200), optionalLine(40)]))
    .min(1)
    .max(100),
  source: line(300).optional(),
});

export const factsBlockSchema = z.strictObject({
  type: z.literal("facts"),
  rows: z
    .array(z.tuple([line(60), line(300)]))
    .min(1)
    .max(6),
});

export const photoBlockSchema = z
  .strictObject({
    type: z.literal("photo"),
    size: z.enum(PHOTO_SIZES),
    photoId: z.uuid(),
    pairPhotoId: z.uuid().optional(),
    caption: line(300).optional(),
  })
  .refine((block) => (block.size === "pair") === (block.pairPhotoId !== undefined), {
    message: "A pair needs a second photo and only a pair may have one",
    path: ["pairPhotoId"],
  });

export const albumBlockSchema = z.strictObject({
  type: z.literal("album"),
  albumId: z.uuid(),
});

export const meetingBlockSchema = z.strictObject({
  type: z.literal("meeting"),
  title: line(120),
  date: z.iso.date(),
  time: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/u)
    .optional(),
  place: line(120),
});

export const newsBlockSchema = z.union([
  blockSchema,
  resultsBlockSchema,
  factsBlockSchema,
  photoBlockSchema,
  albumBlockSchema,
  meetingBlockSchema,
]);

export const newsBodySchema = z.array(newsBlockSchema).min(1).max(500);

export type NewsLayout = z.infer<typeof newsLayoutSchema>;
export type PhotoFocus = z.infer<typeof photoFocusSchema>;
export type NewsPhoto = z.infer<typeof newsPhotoSchema>;
export type NewsBlock = z.infer<typeof newsBlockSchema>;
export type NewsBody = z.infer<typeof newsBodySchema>;
export type ResultsBlock = z.infer<typeof resultsBlockSchema>;
export type FactsBlock = z.infer<typeof factsBlockSchema>;
export type PhotoBlock = z.infer<typeof photoBlockSchema>;
export type MeetingBlock = z.infer<typeof meetingBlockSchema>;

export type EditorialBlock = Exclude<NewsBlock, Block>;

const EDITORIAL_TYPES: ReadonlySet<string> = new Set([
  "results",
  "facts",
  "photo",
  "album",
  "meeting",
]);

export function isEditorialBlock(block: NewsBlock): block is EditorialBlock {
  return EDITORIAL_TYPES.has(block.type);
}

function editorialText(block: EditorialBlock): string {
  switch (block.type) {
    case "results":
      return [block.caption, ...block.rows.flat(), block.source ?? ""].join(" ");
    case "facts":
      return block.rows.flat().join(" ");
    case "photo":
      return block.caption ?? "";
    case "album":
      return "";
    case "meeting":
      return [block.title, block.place].join(" ");
  }
}

export function newsBodyText(body: NewsBody): string {
  return body
    .map((block) => (isEditorialBlock(block) ? editorialText(block) : plainText([block])))
    .join(" ");
}

export function newsPhotoIds(body: NewsBody, cover: NewsPhoto | undefined): readonly string[] {
  const ids = new Set<string>(cover === undefined ? [] : [cover.photoId]);
  for (const block of body) {
    if (block.type === "photo") {
      ids.add(block.photoId);
      if (block.pairPhotoId !== undefined) {
        ids.add(block.pairPhotoId);
      }
    }
  }
  return [...ids];
}
