export type SafeUploadKind = "document" | "kyc" | "receipt";

export type ValidatedUpload = {
  extension: string;
  contentType: string;
};

const signatures: Record<string, (buffer: Buffer) => boolean> = {
  pdf: (b) => b.length >= 5 && b.subarray(0, 5).toString("ascii") === "%PDF-",
  jpg: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  webp: (b) => b.length >= 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
};

export function validateUpload(buffer: Buffer, originalName: string, mimeType: string, kind: SafeUploadKind): ValidatedUpload | null {
  const ext = (originalName.split(".").pop() || "").toLowerCase();
  if (!buffer.length) return null;
  if (kind === "kyc") {
    if (ext === "pdf" && mimeType === "application/pdf" && signatures.pdf(buffer)) return { extension: "pdf", contentType: "application/pdf" };
    if (["jpg", "jpeg"].includes(ext) && ["image/jpeg", "image/pjpeg"].includes(mimeType) && signatures.jpg(buffer)) return { extension: "jpg", contentType: "image/jpeg" };
    if (ext === "png" && mimeType === "image/png" && signatures.png(buffer)) return { extension: "png", contentType: "image/png" };
    if (ext === "webp" && mimeType === "image/webp" && signatures.webp(buffer)) return { extension: "webp", contentType: "image/webp" };
    return null;
  }
  if (kind === "receipt") {
    if (["jpg", "jpeg"].includes(ext) && ["image/jpeg", "image/pjpeg"].includes(mimeType) && signatures.jpg(buffer)) {
      return { extension: "jpg", contentType: "image/jpeg" };
    }
    if (ext === "png" && mimeType === "image/png" && signatures.png(buffer)) {
      return { extension: "png", contentType: "image/png" };
    }
    if (ext === "webp" && mimeType === "image/webp" && signatures.webp(buffer)) {
      return { extension: "webp", contentType: "image/webp" };
    }
    return null;
  }

  if (ext === "pdf" && mimeType === "application/pdf" && signatures.pdf(buffer)) return { extension: "pdf", contentType: "application/pdf" };
  if (["jpg", "jpeg"].includes(ext) && ["image/jpeg", "image/pjpeg"].includes(mimeType) && signatures.jpg(buffer)) return { extension: "jpg", contentType: "image/jpeg" };
  if (ext === "png" && mimeType === "image/png" && signatures.png(buffer)) return { extension: "png", contentType: "image/png" };
  if (ext === "webp" && mimeType === "image/webp" && signatures.webp(buffer)) return { extension: "webp", contentType: "image/webp" };
  if (["docx", "xlsx", "pptx"].includes(ext) && [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ].includes(mimeType) && buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b) {
    return { extension: ext, contentType: mimeType };
  }
  if (ext === "txt" && mimeType === "text/plain" && !buffer.includes(0)) return { extension: "txt", contentType: "text/plain; charset=utf-8" };
  return null;
}
