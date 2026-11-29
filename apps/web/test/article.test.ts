import type { MeetingBlock, NewsBlock, NewsBody, ResultsBlock } from "@zsm3/contracts/news-blocks";
import { describe, it } from "vitest";

import {
  albumThumbCount,
  articleShape,
  bindInlines,
  bindShortWords,
  dotDate,
  focusClass,
  loadArticleMedia,
  meetingOf,
  readingBody,
  resultsView,
} from "../src/lib/article.ts";

const PARAGRAPH: NewsBlock = { type: "paragraph", content: [{ type: "text", text: "Tekst." }] };
const RESULTS: ResultsBlock = {
  type: "results",
  caption: "Wyniki",
  team: true,
  rows: [
    ["I", "Anna Nowak", "3Ta"],
    ["I", "Jan Kowalski", "3Ta"],
    ["II", "Ewa Lis", ""],
  ],
};
const FACTS: NewsBlock = { type: "facts", rows: [["Kiedy", "9 września"]] };
const MEETING: MeetingBlock = {
  type: "meeting",
  title: "Następne spotkanie",
  date: "2026-12-09",
  place: "Biblioteka",
};

function shape(body: NewsBody, hasPhoto: boolean, layout?: "relacja" | "wyniki", title = "Krótki") {
  return articleShape({ title, body, layout }, hasPhoto);
}

describe("article shape", () => {
  it("picks a layout from the photo and the blocks when none is chosen", ({ expect }) => {
    expect(shape([PARAGRAPH], true).layout).toBe("relacja");
    expect(shape([PARAGRAPH, RESULTS], false).layout).toBe("wyniki");
    expect(shape([FACTS], false).layout).toBe("komunikat");
    expect(shape([PARAGRAPH], false).layout).toBe("spotkanie");
  });

  it("keeps a chosen layout but never a report without a photo", ({ expect }) => {
    expect(shape([PARAGRAPH], true, "wyniki").layout).toBe("wyniki");
    expect(shape([PARAGRAPH], false, "relacja").layout).toBe("spotkanie");
  });

  it("sets a big head only for a short report title and a typographic head without a photo", ({
    expect,
  }) => {
    expect(shape([PARAGRAPH], true)).toEqual({ layout: "relacja", big: true, typographic: false });
    expect(shape([PARAGRAPH], true, undefined, "x".repeat(46)).big).toBe(false);
    expect(shape([PARAGRAPH], false).typographic).toBe(true);
  });
});

describe("article blocks", () => {
  it("merges team rows by place and joins distinct classes", ({ expect }) => {
    expect(resultsView(RESULTS)).toEqual({
      rows: [
        ["I", "Anna Nowak, Jan Kowalski", "3Ta"],
        ["II", "Ewa Lis", ""],
      ],
      withGroup: true,
      nameHeading: "Uczniowie",
    });
    const solo = resultsView({ ...RESULTS, team: false, rows: [["I", "Ewa Lis", ""]] });
    expect(solo).toEqual({ rows: [["I", "Ewa Lis", ""]], withGroup: false, nameHeading: "Uczeń" });
  });

  it("chooses 2, 3 or 6 album thumbnails", ({ expect }) => {
    expect([1, 2, 3, 5, 6, 40].map(albumThumbCount)).toEqual([1, 2, 3, 3, 6, 6]);
  });

  it("moves the next meeting out of the reading body", ({ expect }) => {
    const body: NewsBody = [PARAGRAPH, MEETING];
    expect(meetingOf(body)).toEqual(MEETING);
    expect(readingBody(body)).toEqual([PARAGRAPH]);
    expect(meetingOf([PARAGRAPH])).toBeUndefined();
  });

  it("formats focus classes and dotted dates", ({ expect }) => {
    expect(focusClass("tl")).toBe("focus-tl");
    expect(focusClass(undefined)).toBe("focus-mc");
    expect(dotDate("2026-11-05")).toBe("05.11.2026");
  });
});

describe("article media", () => {
  const PHOTO = "01890a5d-ac96-7abc-8def-100000000001";
  const ALBUM = "01890a5d-ac96-7abc-8def-000000000001";
  const found = { id: PHOTO, width: 1600, height: 900, alt: "Hala", sha256: "a1".repeat(32) };

  it("loads the photos used by the article and the linked album", async ({ expect }) => {
    const asked: string[][] = [];
    const reader = {
      photosById: async (ids: readonly string[]) => {
        asked.push([...ids]);
        return Promise.resolve([found]);
      },
      albumById: async () => Promise.resolve(undefined),
    };
    const body: NewsBody = [{ type: "album", albumId: ALBUM }];
    const media = await loadArticleMedia(reader, {
      body,
      photo: { photoId: PHOTO, focus: "mc" },
    });
    expect(asked).toEqual([[PHOTO]]);
    expect(media.photos.get(PHOTO)).toEqual(found);
    expect(media.album).toBeUndefined();
    const plain = await loadArticleMedia(reader, { body: [PARAGRAPH] });
    expect(plain.album).toBeUndefined();
  });
});

describe("Polish typography", () => {
  it("keeps one-letter words with the next word", ({ expect }) => {
    expect(bindShortWords("Złap oddech w górach i z klasą")).toBe(
      "Złap oddech w\u00a0górach i\u00a0z\u00a0klasą",
    );
    expect(bindShortWords("W muzeum")).toBe("W\u00a0muzeum");
    expect(bindInlines([{ type: "text", text: "a my" }])).toEqual([
      { type: "text", text: "a\u00a0my" },
    ]);
  });
});
