import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { Request } from "express";
import type { FileFilterCallback } from "multer";
import { MAX_BANNER_BYTES, bannerUploadOptions, isAllowedBannerMime } from "./banner-upload.js";
import { AppError } from "./utils.js";

function runBannerFilter(mimetype: string): Promise<{ err: unknown; accepted?: boolean }> {
  const options = bannerUploadOptions();
  return new Promise((resolve) => {
    const callback = ((err: Error | null, accepted?: boolean) => {
      resolve({ err, accepted });
    }) as FileFilterCallback;
    options.fileFilter?.({} as Request, { mimetype } as Express.Multer.File, callback);
  });
}

test("bannerUploadOptions enforces size limits and rejects non-image or SVG banner uploads", async () => {
  const options = bannerUploadOptions();
  assert.equal(options.limits?.fileSize, MAX_BANNER_BYTES);
  assert.equal(options.limits?.files, 1);

  for (const allowed of ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]) {
    assert.equal(isAllowedBannerMime(allowed), true, allowed);
    const { err, accepted } = await runBannerFilter(allowed);
    assert.equal(err, null);
    assert.equal(accepted, true);
  }

  for (const dangerous of ["image/svg+xml", "text/html", "application/javascript", "application/x-httpd-php"]) {
    assert.equal(isAllowedBannerMime(dangerous), false, dangerous);
    const { err, accepted } = await runBannerFilter(dangerous);
    assert.equal(accepted, undefined);
    assert.ok(err instanceof AppError);
    assert.equal(err.status, 400);
  }
});

test("compiled backend omits unauthenticated debug-pool and fix-db routes and uses bounded banner upload", () => {
  const serverSource = readFileSync(new URL("./server.js", import.meta.url), "utf8");
  const articlesSource = readFileSync(new URL("./routes/articles.js", import.meta.url), "utf8");
  const adsSource = readFileSync(new URL("./routes/ads.js", import.meta.url), "utf8");

  assert.doesNotMatch(serverSource, /["']\/debug-pool["']/);
  assert.doesNotMatch(articlesSource, /["']\/fix-db["']/);
  assert.match(adsSource, /bannerUploadOptions/);
});
