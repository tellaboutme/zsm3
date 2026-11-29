import type { NewsBody } from "@zsm3/contracts/news-blocks";
import { describe, it } from "vitest";

import {
  draftFromFields,
  fieldValues,
  newBlock,
  type BlockDraft,
} from "../src/lib/panel/blocks.ts";
import { toDocument } from "../src/lib/panel/document.ts";
import { newsDrafts, toNewsBody } from "../src/lib/panel/news-body.ts";

const PHOTO = "01890a5d-ac96-7abc-8def-100000000001";
const SECOND = "01890a5d-ac96-7abc-8def-100000000002";
const ALBUM = "01890a5d-ac96-7abc-8def-000000000001";

const BODY: NewsBody = [
  { type: "paragraph", content: [{ type: "text", text: "Wstęp." }] },
  {
    type: "results",
    caption: "Wyniki",
    team: true,
    rows: [
      ["I", "Anna Nowak", "3Ta"],
      ["II", "Jan Lis", ""],
    ],
    source: "Organizator",
  },
  { type: "results", caption: "Bez źródła", team: false, rows: [["III", "Ewa Kot", ""]] },
  { type: "facts", rows: [["Kiedy", "9 września | 17:00"]] },
  { type: "photo", size: "pair", photoId: PHOTO, pairPhotoId: SECOND, caption: "Hala" },
  { type: "photo", size: "wide", photoId: PHOTO },
  { type: "album", albumId: ALBUM },
  {
    type: "meeting",
    title: "Następne spotkanie",
    date: "2026-12-09",
    time: "14:35",
    place: "Biblioteka",
  },
  { type: "meeting", title: "Bez godziny", date: "2026-12-10", place: "Aula" },
];

describe("editorial blocks in the panel", () => {
  it("round-trips every editorial block through drafts and form fields", ({ expect }) => {
    const drafts = newsDrafts(BODY);
    const refilled = drafts.map((draft) => draftFromFields(draft.kind, fieldValues(draft)));
    expect(refilled).toEqual(drafts);
    expect(toNewsBody(refilled)).toEqual({ ok: true, body: BODY });
  });

  it("starts empty editorial blocks and reports incomplete ones", ({ expect }) => {
    const kinds = ["results", "facts", "photo", "album", "meeting"] as const;
    const empty = kinds.map((kind) => newBlock(kind));
    expect(empty[2]).toEqual({
      kind: "photo",
      size: "column",
      photoId: "",
      pairPhotoId: "",
      caption: "",
    });
    const result = toNewsBody(empty);
    expect(result.ok).toBe(false);
  });

  it("drops the second photo unless the size is a pair", ({ expect }) => {
    const draft: BlockDraft = {
      kind: "photo",
      size: "column",
      photoId: PHOTO,
      pairPhotoId: SECOND,
      caption: "",
    };
    expect(toNewsBody([draft])).toEqual({
      ok: true,
      body: [{ type: "photo", size: "column", photoId: PHOTO }],
    });
  });

  it("leaves editorial blocks out of page documents", ({ expect }) => {
    const drafts: readonly BlockDraft[] = [
      { kind: "paragraph", text: "Tekst." },
      { kind: "album", albumId: ALBUM },
    ];
    expect(toDocument(drafts)).toEqual({
      ok: true,
      document: [{ type: "paragraph", content: [{ type: "text", text: "Tekst." }] }],
    });
  });
});
