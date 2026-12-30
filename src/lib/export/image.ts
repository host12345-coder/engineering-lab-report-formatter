/** Shared image helpers for the DOCX and PDF pipelines. */

export type DecodedImage = { buffer: Buffer; mime: string };

export function decodeDataUrl(dataUrl: string): DecodedImage | null {
  const match = /^data:(image\/(?:png|jpeg|jpg|gif|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase().replace("image/jpg", "image/jpeg");
  try {
    return { buffer: Buffer.from(match[2], "base64"), mime };
  } catch {
    return null;
  }
}

export function imageDimensions(image: DecodedImage | null): { width: number; height: number } {
  const fallback = { width: 800, height: 500 };
  if (!image) return fallback;
  const buf = image.buffer;
  try {
    if (image.mime === "image/png" && buf.length > 24 && buf.toString("ascii", 1, 4) === "PNG") {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (image.mime === "image/gif" && buf.length > 10) {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    if (image.mime === "image/jpeg") {
      let offset = 2;
      while (offset < buf.length) {
        if (buf[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buf[offset + 1];
        const length = buf.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
        }
        offset += 2 + length;
      }
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export const PAGE_WIDTH_IN = 8.5;
export const PAGE_HEIGHT_IN = 11;
