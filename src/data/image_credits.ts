/**
 * Who took each stock photo. Credits belong to the file, because several
 * entries share one photo.
 *
 * To credit a photo, replace its "unknown" entry:
 *   "01.avif": {
 *     status: "verified",
 *     author: "Name",
 *     authorUrl: "https://unsplash.com/@name",
 *     source: "Unsplash",
 *     sourceUrl: "https://unsplash.com/photos/...",
 *   },
 * Leave it "unknown" rather than guess. Unknown photos show no credit.
 */
import type { ImageMetadata } from "astro";

export type ImageCredit =
  | {
      status: "verified";
      author: string;
      authorUrl: string;
      source: string;
      sourceUrl: string;
    }
  | { status: "own" }
  | { status: "unknown" };

const UNKNOWN: ImageCredit = { status: "unknown" };

export const stockCredits: Record<string, ImageCredit> = {
  "01.avif": { status: "unknown" },
  "02.avif": { status: "unknown" },
  "04.avif": { status: "unknown" },
  "05.avif": { status: "unknown" },
  "06.avif": { status: "unknown" },
  "07.avif": { status: "unknown" },
  "08.avif": { status: "unknown" },
  "09.avif": { status: "unknown" },
  "10.jpg": { status: "unknown" },
  "11.jpg": { status: "unknown" },
  "12.jpg": { status: "unknown" },
  "13.jpg": { status: "unknown" },
  "14.jpg": { status: "unknown" },
  "15.jpg": { status: "unknown" },
  "16.jpg": { status: "unknown" },
  "17.jpg": { status: "unknown" },
  "18.jpg": { status: "unknown" },
  "19.jpg": { status: "unknown" },
};

const STOCK_FOLDER = "/assets/thejournal/stock/";

/**
 * Matches on Astro's non-enumerable `fsPath`. Reading `src` instead would
 * make the build ship the full-size original.
 */
export function findImageCredit(image: ImageMetadata): ImageCredit {
  const path = "fsPath" in image ? String(image.fsPath) : "";
  const [, file] = path.replaceAll("\\", "/").split(STOCK_FOLDER);
  return (file && stockCredits[file]) || UNKNOWN;
}
