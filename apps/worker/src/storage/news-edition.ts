import { newsSchema, type News } from "@zsm3/contracts/content";
import type { z } from "zod";

const editionSchema = newsSchema.pick({ layout: true, kicker: true, featured: true, photo: true });

export function editionOf(json: string | null): z.infer<typeof editionSchema> {
  return json === null ? {} : editionSchema.parse(JSON.parse(json));
}

export function editionJson(item: News): string | null {
  const edition = {
    ...(item.layout === undefined ? {} : { layout: item.layout }),
    ...(item.kicker === undefined ? {} : { kicker: item.kicker }),
    ...(item.featured === undefined ? {} : { featured: item.featured }),
    ...(item.photo === undefined ? {} : { photo: item.photo }),
  };
  return Object.keys(edition).length === 0 ? null : JSON.stringify(edition);
}
