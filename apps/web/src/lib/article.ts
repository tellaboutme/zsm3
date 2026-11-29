import type { PublicAlbumView, PublicPhoto } from "@zsm3/contracts/gallery-public";
import {
  newsPhotoIds,
  type MeetingBlock,
  type NewsBody,
  type NewsLayout,
  type NewsPhoto,
  type PhotoFocus,
  type ResultsBlock,
} from "@zsm3/contracts/news-blocks";

export const BIG_TITLE_LIMIT = 45;

export interface ArticleShape {
  readonly layout: NewsLayout;
  readonly big: boolean;
  readonly typographic: boolean;
}

function defaultLayout(body: NewsBody, hasPhoto: boolean): NewsLayout {
  if (hasPhoto) {
    return "relacja";
  }
  if (body.some((block) => block.type === "results")) {
    return "wyniki";
  }
  if (body.some((block) => block.type === "facts")) {
    return "komunikat";
  }
  return "spotkanie";
}

export function articleShape(
  item: {
    readonly title: string;
    readonly body: NewsBody;
    readonly layout?: NewsLayout | undefined;
  },
  hasPhoto: boolean,
): ArticleShape {
  const wanted = item.layout ?? defaultLayout(item.body, hasPhoto);
  const layout = wanted === "relacja" && !hasPhoto ? defaultLayout(item.body, false) : wanted;
  return {
    layout,
    big: layout === "relacja" && item.title.length <= BIG_TITLE_LIMIT,
    typographic: !hasPhoto,
  };
}

export function focusClass(focus: PhotoFocus | undefined): string {
  return `focus-${focus ?? "mc"}`;
}

export type ResultRow = readonly [string, string, string];

function mergedRows(rows: readonly ResultRow[]): readonly ResultRow[] {
  const merged: [string, string, string][] = [];
  for (const [place, name, group] of rows) {
    const same = merged.find((row) => row[0] === place);
    if (same === undefined) {
      merged.push([place, name, group]);
    } else {
      same[1] = `${same[1]}, ${name}`;
      same[2] = [same[2], group]
        .filter((part, index, all) => part !== "" && all.indexOf(part) === index)
        .join(", ");
    }
  }
  return merged;
}

export interface ResultsView {
  readonly rows: readonly ResultRow[];
  readonly withGroup: boolean;
  readonly nameHeading: string;
}

export function resultsView(block: ResultsBlock): ResultsView {
  const rows = block.team ? mergedRows(block.rows) : block.rows;
  return {
    rows,
    withGroup: rows.some((row) => row[2] !== ""),
    nameHeading: block.team ? "Uczniowie" : "Uczeń",
  };
}

export function albumThumbCount(available: number): number {
  if (available >= 6) {
    return 6;
  }
  return available >= 3 ? 3 : Math.min(available, 2);
}

export function meetingOf(body: NewsBody): MeetingBlock | undefined {
  return body.find((block): block is MeetingBlock => block.type === "meeting");
}

export function readingBody(body: NewsBody): NewsBody {
  return body.filter((block) => block.type !== "meeting");
}

export function dotDate(iso: string): string {
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
}

export interface ArticleMedia {
  readonly photos: ReadonlyMap<string, PublicPhoto>;
  readonly album: PublicAlbumView | undefined;
}

export interface MediaReader {
  photosById(ids: readonly string[]): Promise<readonly PublicPhoto[]>;
  albumById(id: string): Promise<PublicAlbumView | undefined>;
}

export async function loadArticleMedia(
  reader: MediaReader,
  item: { readonly body: NewsBody; readonly photo?: NewsPhoto | undefined },
): Promise<ArticleMedia> {
  const albumBlock = item.body.find((block) => block.type === "album");
  const [photos, album] = await Promise.all([
    reader.photosById(newsPhotoIds(item.body, item.photo)),
    albumBlock === undefined ? undefined : reader.albumById(albumBlock.albumId),
  ]);
  return { photos: new Map(photos.map((photo) => [photo.id, photo])), album };
}

const SHORT_WORD = /(?<=^|\s)([aiouwz]) /giu;

export function bindShortWords(text: string): string {
  return text.replaceAll(SHORT_WORD, "$1\u00a0");
}

export function bindInlines<Run extends { readonly text: string }>(runs: readonly Run[]): Run[] {
  return runs.map((run) => ({ ...run, text: bindShortWords(run.text) }));
}
