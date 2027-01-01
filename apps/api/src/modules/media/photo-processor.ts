import { Injectable } from "@nestjs/common";
import sharp from "sharp";
import { ValidationFailedError } from "../../common/problem/domain-error";

const FULL_MAX_EDGE_PX = 1600;
const THUMB_MAX_EDGE_PX = 320;
const JPEG_QUALITY = 82;
const ALLOWED_FORMATS: readonly string[] = ["jpeg", "png", "webp"];

export interface ProcessedPhoto {
  readonly full: Buffer;
  readonly thumb: Buffer;
  readonly width: number;
  readonly height: number;
}

/**
 * Re-encodes an upload to JPEG: applies the EXIF rotation, then drops all
 * metadata (incl. GPS) and limits the size. Rejects anything that is not an image.
 */
@Injectable()
export class PhotoProcessor {
  async process(input: Buffer): Promise<ProcessedPhoto> {
    await this.assertSupportedImage(input);
    const full = await this.encode(input, FULL_MAX_EDGE_PX);
    const thumb = await this.encode(input, THUMB_MAX_EDGE_PX);
    const { width, height } = await sharp(full).metadata();
    return { full, thumb, width: width ?? 1, height: height ?? 1 };
  }

  private async assertSupportedImage(input: Buffer): Promise<void> {
    const format = await sharp(input)
      .metadata()
      .then((metadata) => metadata.format)
      .catch(() => undefined);
    if (!format || !ALLOWED_FORMATS.includes(format)) {
      throw new ValidationFailedError([
        { field: "photo", code: "UNSUPPORTED_FORMAT" },
      ]);
    }
  }

  private encode(input: Buffer, maxEdge: number): Promise<Buffer> {
    return sharp(input)
      .rotate()
      .resize({
        width: maxEdge,
        height: maxEdge,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: JPEG_QUALITY })
      .toBuffer();
  }
}
