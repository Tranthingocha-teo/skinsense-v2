import { describe, expect, it } from "vitest";
import { checkImageFile, MAX_IMAGE_BYTES } from "./upload-limits";

describe("checkImageFile", () => {
  it("accepts an image at exactly the size limit", () => {
    expect(checkImageFile({ size: MAX_IMAGE_BYTES, type: "image/jpeg" })).toBeNull();
  });

  it("rejects an image one byte over the limit", () => {
    expect(checkImageFile({ size: MAX_IMAGE_BYTES + 1, type: "image/png" })).toContain("10MB");
  });

  it("rejects a file that is not an image, whatever its size", () => {
    expect(checkImageFile({ size: 1, type: "application/pdf" })).toContain("Định dạng không hợp lệ");
  });

  it("matches the type case-insensitively", () => {
    expect(checkImageFile({ size: 1, type: "IMAGE/WEBP" })).toBeNull();
  });

  it("leaves a file with no reported type to the server, but still checks its size", () => {
    expect(checkImageFile({ size: 1 })).toBeNull();
    expect(checkImageFile({ size: MAX_IMAGE_BYTES + 1, type: "" })).not.toBeNull();
  });
});
