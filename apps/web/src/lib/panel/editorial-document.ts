import type { EditorialBlock, NewsBlock } from "@zsm3/contracts/news-blocks";

import type { EditorialDraft } from "./blocks-editorial.ts";

function lines(value: string): readonly string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function cellsOf(line: string): readonly string[] {
  return line.split("|").map((cell) => cell.trim());
}

function cellAt(cells: readonly string[], index: number): string {
  return cells.at(index) ?? "";
}

function present(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function withSource(source: string | undefined): { source?: string } {
  return source === undefined ? {} : { source };
}

function withPair(pairPhotoId: string | undefined): { pairPhotoId?: string } {
  return pairPhotoId === undefined ? {} : { pairPhotoId };
}

function withCaption(caption: string | undefined): { caption?: string } {
  return caption === undefined ? {} : { caption };
}

function withTime(time: string | undefined): { time?: string } {
  return time === undefined ? {} : { time };
}

function resultsOf(draft: Extract<EditorialDraft, { kind: "results" }>): NewsBlock {
  return {
    type: "results",
    caption: draft.caption.trim(),
    team: draft.team,
    rows: lines(draft.rows).map((line) => {
      const cells = cellsOf(line);
      return [cellAt(cells, 0), cellAt(cells, 1), cellAt(cells, 2)];
    }),
    ...withSource(present(draft.source)),
  };
}

export function editorialToBlock(draft: EditorialDraft): NewsBlock {
  switch (draft.kind) {
    case "results":
      return resultsOf(draft);
    case "facts":
      return {
        type: "facts",
        rows: lines(draft.rows).map((line) => {
          const cells = cellsOf(line);
          return [cellAt(cells, 0), cells.slice(1).join(" | ")];
        }),
      };
    case "photo":
      return {
        type: "photo",
        size: draft.size,
        photoId: draft.photoId.trim(),
        ...withPair(present(draft.size === "pair" ? draft.pairPhotoId : "")),
        ...withCaption(present(draft.caption)),
      };
    case "album":
      return { type: "album", albumId: draft.albumId.trim() };
    case "meeting":
      return {
        type: "meeting",
        title: draft.title.trim(),
        date: draft.date,
        place: draft.place.trim(),
        ...withTime(present(draft.time)),
      };
  }
}

export function editorialDraftOf(block: EditorialBlock): EditorialDraft {
  switch (block.type) {
    case "results":
      return {
        kind: "results",
        caption: block.caption,
        team: block.team,
        rows: block.rows.map((row) => row.filter((cell) => cell.length > 0).join(" | ")).join("\n"),
        source: block.source ?? "",
      };
    case "facts":
      return { kind: "facts", rows: block.rows.map((row) => row.join(" | ")).join("\n") };
    case "photo":
      return {
        kind: "photo",
        size: block.size,
        photoId: block.photoId,
        pairPhotoId: block.pairPhotoId ?? "",
        caption: block.caption ?? "",
      };
    case "album":
      return { kind: "album", albumId: block.albumId };
    case "meeting":
      return {
        kind: "meeting",
        title: block.title,
        date: block.date,
        time: block.time ?? "",
        place: block.place,
      };
  }
}
