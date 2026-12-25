import { imageSize, publicImagePath } from "@/lib/articles/image-size";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const bytes = (length: number, write: (b: Buffer) => void) => {
    const b = Buffer.alloc(length);
    write(b);
    return b;
};
const webp = (chunk: string, write: (b: Buffer) => void) =>
    bytes(40, (b) => {
        b.write("RIFF", 0, "latin1");
        b.write("WEBP", 8, "latin1");
        b.write(chunk, 12, "latin1");
        write(b);
    });
// SOI, an APP0 segment of 16 bytes, then the given marker's segment.
const jpeg = (marker: number) =>
    bytes(40, (b) => {
        b.writeUInt32BE(0xffd8ffe0, 0);
        b.writeUInt16BE(16, 4);
        b.writeUInt16BE(0xff00 | marker, 20);
        b.writeUInt16BE(17, 22);
        b.writeUInt16BE(398, 25);
        b.writeUInt16BE(520, 27);
    });
const svg = (attributes: string) => Buffer.from(`<?xml version="1.0"?><svg ${attributes}><g width="9"/></svg>`);
const size = { width: 520, height: 398 };

describe("imageSize", () => {
    it("PNG", () => {
        const png = bytes(40, (b) => {
            b.write("\x89PNG", 0, "latin1");
            b.writeUInt32BE(520, 16);
            b.writeUInt32BE(398, 20);
        });
        expect(imageSize(png)).toEqual(size);
    });
    it("GIF", () => {
        const gif = bytes(40, (b) => {
            b.write("GIF89a", 0, "latin1");
            b.writeUInt16LE(520, 6);
            b.writeUInt16LE(398, 8);
        });
        expect(imageSize(gif)).toEqual(size);
    });
    it("JPEG, baseline and progressive", () => {
        expect(imageSize(jpeg(0xc0))).toEqual(size);
        expect(imageSize(jpeg(0xc2))).toEqual(size);
    });
    it("WebP: extended, lossless, lossy", () => {
        const extended = webp("VP8X", (b) => {
            b.writeUIntLE(519, 24, 3);
            b.writeUIntLE(397, 27, 3);
        });
        const lossless = webp("VP8L", (b) => b.writeUInt32LE(519 | (397 << 14), 21));
        const lossy = webp("VP8 ", (b) => {
            b.writeUInt16LE(520, 26);
            b.writeUInt16LE(398, 28);
        });
        for (const file of [extended, lossless, lossy]) expect(imageSize(file)).toEqual(size);
    });
    it("SVG with a size of its own", () => {
        expect(imageSize(svg('width="520" height="398px" viewBox="0 0 10 10"'))).toEqual(size);
    });
    it("SVG with only a viewBox: a cover's width, at its ratio", () => {
        expect(imageSize(svg('viewBox="0 0 24 12"'))).toEqual({ width: 1200, height: 600 });
        expect(imageSize(svg('width="100%" height="100%" viewBox="0,0,24,12"'))).toEqual({ width: 1200, height: 600 });
    });
    it("the demo cover", () => {
        expect(imageSize(readFileSync("public/articles/writing-articles/cover.svg"))).toEqual({
            width: 1200,
            height: 630,
        });
    });
    it.each([
        ["an SVG without size nor viewBox", svg('stroke-width="2"')],
        ["an SVG with an empty viewBox", svg('viewBox="0 0 0 0"')],
        ["a JPEG without a frame", jpeg(0xc4)],
        ["an unknown WebP chunk", webp("ABCD", () => undefined)],
        ["another format", Buffer.from("%PDF-1.7, or any text that is not an image")],
        ["an empty file", Buffer.alloc(0)],
    ])("%s: no size", (_name, file) => expect(imageSize(file)).toBeUndefined());
});

describe("publicImagePath", () => {
    it.each([
        ["/a/b.png", "/a/b.png"],
        ["/a.png?v=2#x", "/a.png"],
        ["/my%20image.png", "/my image.png"],
    ])("%s: a file of public/", (src, file) => expect(publicImagePath(src)).toBe(file));
    it.each(["https://example.com/a.png", "//example.com/a.png", "a.png", "", "/bad%.png"])("'%s': none", (src) =>
        expect(publicImagePath(src)).toBeUndefined(),
    );
});
