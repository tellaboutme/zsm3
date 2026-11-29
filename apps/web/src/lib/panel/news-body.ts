import {
  isEditorialBlock,
  newsBodySchema,
  type NewsBlock,
  type NewsBody,
} from "@zsm3/contracts/news-blocks";

import { isEditorialDraft, type BlockDraft } from "./blocks.ts";
import { draftOf, draftToBlock, invalidRows } from "./document.ts";
import { editorialDraftOf, editorialToBlock } from "./editorial-document.ts";

export type NewsBodyResult =
  | { readonly ok: true; readonly body: NewsBody }
  | { readonly ok: false; readonly issues: readonly string[] };

function blocksOf(draft: BlockDraft): readonly NewsBlock[] {
  return isEditorialDraft(draft) ? [editorialToBlock(draft)] : draftToBlock(draft);
}

export function toNewsBody(blockDrafts: readonly BlockDraft[]): NewsBodyResult {
  const parsed = newsBodySchema.safeParse(blockDrafts.flatMap(blocksOf));
  if (parsed.success) {
    return { ok: true, body: parsed.data };
  }
  return { ok: false, issues: invalidRows(parsed.error.issues) };
}

export function newsDrafts(body: NewsBody): readonly BlockDraft[] {
  return body.flatMap((block) =>
    isEditorialBlock(block) ? [editorialDraftOf(block)] : draftOf(block),
  );
}
