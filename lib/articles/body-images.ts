// Images of a Markdown body that open in the modal (docs/articles.md → Images in the body): a rehype
// plugin, pure. It leaves one kind of node to the renderer (components/content/ArticleBody.tsx): an
// <a> with `dataZoomAlt`, never nested in another link.
import type { ExtraProps } from "react-markdown";

export type HastElement = NonNullable<ExtraProps["node"]>;
type HastNode = HastElement["children"][number];
interface HastParent {
    children: HastNode[];
}

const IMAGE_FILE = /\.(?:avif|gif|jpe?g|png|svg|webp)$/i;
// "https://…", "mailto:…" or "//host/…".
const OTHER_SITE = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/** An image file of this site (path only): the one link target that opens in the modal. */
export const isOwnImageFile = (href: string): boolean =>
    !OTHER_SITE.test(href) && IMAGE_FILE.test(href.split(/[?#]/)[0]);

const altOf = (img: HastElement): string => String(img.properties.alt ?? "");

function imagesIn(parent: HastParent): HastElement[] {
    return parent.children.flatMap((node) => {
        if (node.type !== "element") return [];
        return node.tagName === "img" ? [node] : imagesIn(node);
    });
}

function transform(parent: HastParent): void {
    parent.children = parent.children.map((node) => {
        if (node.type !== "element") return node;
        if (node.tagName === "a") {
            const images = imagesIn(node);
            if (images.length && isOwnImageFile(String(node.properties.href))) {
                node.properties.dataZoomAlt = images.map(altOf).find(Boolean) ?? "";
            }
            return node; // Any other link stays as it is, and so does an image inside it.
        }
        if (node.tagName === "img" && node.properties.src) {
            const properties = { href: node.properties.src, dataZoomAlt: altOf(node) };
            return { type: "element", tagName: "a", properties, children: [node] };
        }
        transform(node);
        return node;
    });
}

/** `![alt](/a.png)` links to itself; `[![alt](/small.webp)](/large.png)` is marked as an image link. */
export const rehypeBodyImages = () => (tree: HastParent) => transform(tree);
