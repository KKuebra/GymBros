import { Catch, PayloadTooLargeException } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { PHOTO_MAX_BYTES } from "@gymbro/shared";
import { ValidationFailedError } from "../../common/problem/domain-error";
import { ProblemDetailsFilter } from "../../common/problem/problem-details.filter";

/** Options of the multer `photo` field: one file up to 8 MB, held in memory for re-encoding. */
export const PHOTO_UPLOAD_OPTIONS = {
  limits: { fileSize: PHOTO_MAX_BYTES, files: 1 },
};

/** The multipart file as multer hands it over (only what we read). */
export interface UploadedPhoto {
  readonly buffer: Buffer;
}

/** Maps multer's "file too large" (413) to the contract's `400 photo TOO_LARGE`. */
@Catch(PayloadTooLargeException)
export class PhotoTooLargeFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost): void {
    new ProblemDetailsFilter().catch(
      new ValidationFailedError([{ field: "photo", code: "TOO_LARGE" }]),
      host,
    );
  }
}
