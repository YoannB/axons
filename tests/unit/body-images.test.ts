import { isOwnImageFile, rehypeBodyImages, type HastElement } from "@/lib/articles/body-images";
import { describe, expect, it } from "vitest";

type Child = HastElement["children"][number];
const el = (tagName: string, properties: HastElement["properties"], ...children: Child[]): HastElement => ({
    type: "element",
    tagName,
    properties,
    children,
});
const text = (value: string): Child => ({ type: "text", value });
const run = (...children: Child[]) => {
    const tree = { children };
    rehypeBodyImages()(tree);
    return tree.children;
};

describe("isOwnImageFile", () => {
    it.each(["/a.png", "/a/b.JPG", "/a.jpeg?v=2", "/a.svg#x", "a.webp", "../a.avif", "/a.gif"])("%s: yes", (href) =>
        expect(isOwnImageFile(href)).toBe(true),
    );
    it.each(["/page", "/a.pdf", "/png", "/page?image=a.png", "https://x.com/a.png", "//x.com/a.png", "", "#a.png"])(
        "'%s': no",
        (href) => expect(isOwnImageFile(href)).toBe(false),
    );
});

describe("rehypeBodyImages", () => {
    it("wraps a lone image, at any depth, in a link to itself", () => {
        const img = el("img", { src: "/a.png", alt: "A" });
        expect(run(el("p", {}, text("x"), el("em", {}, img)))).toEqual([
            el("p", {}, text("x"), el("em", {}, el("a", { href: "/a.png", dataZoomAlt: "A" }, img))),
        ]);
    });
    it("marks a link to an image file with the first alt text found in it", () => {
        const images = [
            el("img", { src: "/s.webp" }),
            text(" "),
            el("em", {}, el("img", { src: "/t.webp", alt: "T" })),
        ];
        const [link] = run(el("a", { href: "/large.png" }, ...images));
        expect(link).toEqual(el("a", { href: "/large.png", dataZoomAlt: "T" }, ...images));
    });
    it("an image without alt text still opens", () => {
        expect(run(el("img", { src: "/a.png" }))).toMatchObject([{ properties: { dataZoomAlt: "" } }]);
        expect(run(el("a", { href: "/b.png" }, el("img", { src: "/a.png" })))).toMatchObject([
            { properties: { dataZoomAlt: "" } },
        ]);
    });
    it.each([
        ["an image linked to a page", el("a", { href: "/page" }, el("img", { src: "/a.png", alt: "A" }))],
        ["an image linked to another site", el("a", { href: "https://x.com/b.png" }, el("img", { src: "/a.png" }))],
        ["a text link to an image", el("a", { href: "/a.png" }, text("see it"))],
        ["an image without address", el("img", { alt: "A" })],
    ])("leaves %s untouched", (_name, node) => {
        expect(run(structuredClone(node))).toEqual([node]);
    });
});
