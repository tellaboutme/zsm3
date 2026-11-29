import { PHOTO_SIZES } from "@zsm3/contracts/news-blocks";

export const editorialKinds = ["results", "facts", "photo", "album", "meeting"] as const;

export type EditorialKind = (typeof editorialKinds)[number];

export type PhotoSize = (typeof PHOTO_SIZES)[number];

export type EditorialDraft =
  | {
      readonly kind: "results";
      readonly caption: string;
      readonly team: boolean;
      readonly rows: string;
      readonly source: string;
    }
  | { readonly kind: "facts"; readonly rows: string }
  | {
      readonly kind: "photo";
      readonly size: PhotoSize;
      readonly photoId: string;
      readonly pairPhotoId: string;
      readonly caption: string;
    }
  | { readonly kind: "album"; readonly albumId: string }
  | {
      readonly kind: "meeting";
      readonly title: string;
      readonly date: string;
      readonly time: string;
      readonly place: string;
    };

type Fields = Readonly<Record<string, string>>;

export const editorialLabels: Readonly<Record<EditorialKind, string>> = {
  results: "Wyniki",
  facts: "Najważniejsze",
  photo: "Zdjęcie",
  album: "Galeria z albumu",
  meeting: "Następne spotkanie",
};

export function isEditorialKind(kind: string): kind is EditorialKind {
  return editorialKinds.some((known) => known === kind);
}

function sizeOf(value: string | undefined): PhotoSize {
  return PHOTO_SIZES.find((size) => size === value) ?? "column";
}

export const EDITORIAL_MAKERS: Readonly<Record<EditorialKind, (fields: Fields) => EditorialDraft>> =
  {
    results: (fields) => ({
      kind: "results",
      caption: fields["caption"] ?? "",
      team: fields["team"] === "true",
      rows: fields["rows"] ?? "",
      source: fields["source"] ?? "",
    }),
    facts: (fields) => ({ kind: "facts", rows: fields["rows"] ?? "" }),
    photo: (fields) => ({
      kind: "photo",
      size: sizeOf(fields["size"]),
      photoId: fields["photoId"] ?? "",
      pairPhotoId: fields["pairPhotoId"] ?? "",
      caption: fields["caption"] ?? "",
    }),
    album: (fields) => ({ kind: "album", albumId: fields["albumId"] ?? "" }),
    meeting: (fields) => ({
      kind: "meeting",
      title: fields["title"] ?? "",
      date: fields["date"] ?? "",
      time: fields["time"] ?? "",
      place: fields["place"] ?? "",
    }),
  };

export function newEditorialBlock(kind: EditorialKind): EditorialDraft {
  return EDITORIAL_MAKERS[kind]({});
}

export function editorialFieldValues(draft: EditorialDraft): Fields {
  switch (draft.kind) {
    case "results":
      return {
        caption: draft.caption,
        team: draft.team ? "true" : "false",
        rows: draft.rows,
        source: draft.source,
      };
    case "facts":
      return { rows: draft.rows };
    case "photo":
      return {
        size: draft.size,
        photoId: draft.photoId,
        pairPhotoId: draft.pairPhotoId,
        caption: draft.caption,
      };
    case "album":
      return { albumId: draft.albumId };
    case "meeting":
      return { title: draft.title, date: draft.date, time: draft.time, place: draft.place };
  }
}
