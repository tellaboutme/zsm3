import { describe, it } from "vitest";

import {
  isEditorialBlock,
  newsBodySchema,
  newsBodyText,
  newsPhotoIds,
  type NewsBody,
} from "../src/news-blocks.ts";

const PHOTO = "01890a5d-ac96-7abc-8def-100000000001";
const SECOND = "01890a5d-ac96-7abc-8def-100000000002";
const ALBUM = "01890a5d-ac96-7abc-8def-000000000001";

const BODY: NewsBody = [
  { type: "paragraph", content: [{ type: "text", text: "Wstęp" }] },
  {
    type: "results",
    caption: "Wyniki",
    team: false,
    rows: [["I", "Anna Nowak", "3Ta"]],
    source: "Organizator",
  },
  { type: "results", caption: "Bez źródła", team: true, rows: [["II", "Jan Lis", ""]] },
  { type: "facts", rows: [["Kiedy", "Jutro"]] },
  { type: "photo", size: "pair", photoId: PHOTO, pairPhotoId: SECOND, caption: "Hala" },
  { type: "photo", size: "column", photoId: PHOTO },
  { type: "album", albumId: ALBUM },
  { type: "meeting", title: "Spotkanie", date: "2026-12-09", place: "Biblioteka" },
];

describe("news blocks", () => {
  it("accepts editorial blocks next to rich text", ({ expect }) => {
    expect(newsBodySchema.parse(BODY)).toEqual(BODY);
    expect(BODY.map(isEditorialBlock)).toEqual([false, true, true, true, true, true, true, true]);
  });

  it("needs a second photo exactly for a pair", ({ expect }) => {
    const pairWithout = { type: "photo", size: "pair", photoId: PHOTO };
    const columnWith = { type: "photo", size: "column", photoId: PHOTO, pairPhotoId: SECOND };
    expect(newsBodySchema.safeParse([pairWithout]).success).toBe(false);
    expect(newsBodySchema.safeParse([columnWith]).success).toBe(false);
  });

  it("checks the meeting time", ({ expect }) => {
    const meeting = { type: "meeting", title: "Klub", date: "2026-12-09", place: "Aula" };
    expect(newsBodySchema.safeParse([{ ...meeting, time: "14:35" }]).success).toBe(true);
    expect(newsBodySchema.safeParse([{ ...meeting, time: "25:00" }]).success).toBe(false);
  });

  it("collects searchable text of every block", ({ expect }) => {
    expect(newsBodyText(BODY)).toBe(
      "Wstęp Wyniki I Anna Nowak 3Ta Organizator Bez źródła II Jan Lis   Kiedy Jutro Hala   Spotkanie Biblioteka",
    );
  });

  it("lists the photos used by the cover and the blocks once", ({ expect }) => {
    expect(newsPhotoIds(BODY, { photoId: SECOND, focus: "mc" })).toEqual([SECOND, PHOTO]);
    expect(newsPhotoIds(BODY, undefined)).toEqual([PHOTO, SECOND]);
  });
});
