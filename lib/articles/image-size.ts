// Pixel size of a PNG, GIF, JPEG, WebP or SVG file, read in its bytes (pure; the IO is
// lib/articles/source.ts → publicImageSize). It goes into the width/height attributes of the cover and
// of the body images: the browser reserves their place before loading them, and never enlarges them
// (docs/articles.md → Cover image, Images in the body).

export interface ImageSize {
    width: number;
    height: number;
}

/** File path under public/ of an image address of this site; undefined for any other address. */
export function publicImagePath(src: string): string | undefined {
    if (!src.startsWith("/") || src.startsWith("//")) return undefined;
    try {
        return decodeURIComponent(src.replace(/[?#].*$/, ""));
    } catch {
        return undefined;
    }
}

/** Undefined when the format is unknown or the file is damaged: the page then sends no size. */
export function imageSize(bytes: Uint8Array): ImageSize | undefined {
    const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const size = readSize(file);
    return size && size.width > 0 && size.height > 0 ? size : undefined;
}

function readSize(file: Buffer): ImageSize | undefined {
    if (file.length >= 30) {
        if (file.toString("latin1", 1, 4) === "PNG")
            return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
        if (file.toString("latin1", 0, 4) === "GIF8")
            return { width: file.readUInt16LE(6), height: file.readUInt16LE(8) };
        if (file.toString("latin1", 8, 12) === "WEBP") return webpSize(file);
        if (file.readUInt16BE(0) === 0xffd8) return jpegSize(file);
    }
    return svgSize(file.toString("utf8"));
}

function webpSize(file: Buffer): ImageSize | undefined {
    switch (file.toString("latin1", 12, 16)) {
        case "VP8X":
            return { width: file.readUIntLE(24, 3) + 1, height: file.readUIntLE(27, 3) + 1 };
        case "VP8L": {
            const bits = file.readUInt32LE(21);
            return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
        }
        case "VP8 ":
            return { width: file.readUInt16LE(26) & 0x3fff, height: file.readUInt16LE(28) & 0x3fff };
        default:
            return undefined;
    }
}

// Segments (marker, length) up to the frame header SOF0-SOF15, which holds the size.
function jpegSize(file: Buffer): ImageSize | undefined {
    let at = 2;
    while (at + 9 <= file.length && file[at] === 0xff) {
        const marker = file[at + 1];
        const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
        if (isFrame) return { width: file.readUInt16BE(at + 7), height: file.readUInt16BE(at + 5) };
        at += 2 + file.readUInt16BE(at + 2);
    }
    return undefined;
}

// An SVG without a size of its own (only a viewBox) can be drawn at any width: that of a cover export.
const SVG_WIDTH = 1200;

function svgSize(source: string): ImageSize | undefined {
    const tag = /<svg\b[^>]*>/i.exec(source)?.[0];
    if (!tag) return undefined;
    const length = (name: string) =>
        Number(new RegExp(`\\s${name}=["']\\s*(\\d+(?:\\.\\d+)?)(?:px)?\\s*["']`).exec(tag)?.[1]);
    const [width, height] = [length("width"), length("height")];
    if (width && height) return { width: Math.round(width), height: Math.round(height) };
    const box = /\sviewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/.exec(tag);
    return box ? { width: SVG_WIDTH, height: Math.round((SVG_WIDTH * Number(box[2])) / Number(box[1])) } : undefined;
}
