import multer, { type Options } from "multer";
import { AppError } from "./utils.js";

export const MAX_BANNER_BYTES = 8 * 1024 * 1024;
const ALLOWED_BANNER_MIME = /^image\/(jpeg|png|webp|gif|avif)$/i;

/** Checks whether an uploaded ad banner MIME type is an allowed raster/animated image format. */
export function isAllowedBannerMime(mimetype: string): boolean {
  return ALLOWED_BANNER_MIME.test(mimetype.trim());
}

/** Builds bounded Multer upload options for admin ad banner uploads. */
export function bannerUploadOptions(): Options {
  return {
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_BANNER_BYTES, files: 1 },
    fileFilter: (_req, file, callback) => {
      if (isAllowedBannerMime(file.mimetype)) {
        callback(null, true);
        return;
      }
      callback(new AppError(400, "Only JPEG, PNG, WebP, GIF, or AVIF image banners are allowed"));
    },
  };
}
