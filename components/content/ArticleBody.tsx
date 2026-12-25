import { rehypeBodyImages } from "@/lib/articles/body-images";
import type { ImageSize } from "@/lib/articles/image-size";
import stylus from "highlight.js/lib/languages/stylus";
import { common } from "lowlight";
import Markdown, { type Components } from "react-markdown";
import rehypeHighlight, { type Options as HighlightOptions } from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { CoverZoom, type CoverZoomProps } from "./CoverZoom";

// Markdown rendered as React elements (no dangerouslySetInnerHTML; raw HTML in the source is
// not interpreted). GitHub-flavored: tables, task lists, strikethrough, autolinks; highlighted code.
// The article title is the page <h1>: a "# Heading" in the body is demoted to <h2>.
// Fenced code blocks are highlighted at render (Server Component, static page): highlight.js
// grammars via lowlight emit `hljs-*` classes, coloured by tokens in styles/articles.css; no
// client JS is added. Languages = lowlight's `common` set (js/ts, bash/sh, html/xml, css, scss,
// json, yaml, markdown, …) + stylus. An unknown or missing language stays plain text (no
// auto-detection, no error: rehype-highlight only records a vfile message).
const HIGHLIGHT_OPTIONS: HighlightOptions = { languages: { ...common, stylus }, detect: false };

// Images open in the cover's modal: rehypeBodyImages wraps them in a link marked `dataZoomAlt`, or
// marks the author's link to a larger file (docs/articles.md → Images in the body).
const componentsWith = ({ imageLabels, imageSize }: Omit<ArticleBodyProps, "markdown">): Components => ({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- `node` (hast) must not reach the DOM
    h1: ({ node, ...props }) => <h2 {...props} />,
    a: ({ node, href, ...props }) => {
        const zoomAlt = node?.properties.dataZoomAlt;
        if (typeof zoomAlt === "string") {
            // An address react-markdown refused (e.g. `data:`) arrives empty: nothing to open.
            if (!href) return <>{props.children}</>;
            return (
                <CoverZoom variant="body" href={href} alt={zoomAlt} labels={imageLabels}>
                    {props.children}
                </CoverZoom>
            );
        }
        return href && /^https?:\/\//.test(href) ? (
            <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
        ) : (
            <a href={href} {...props} />
        );
    },
    // The size of the file reserves the image's place: the text does not move when it loads.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    img: ({ node, alt, ...props }) => (
        // eslint-disable-next-line @next/next/no-img-element -- Markdown images: any format, any host
        <img
            alt={alt ?? ""}
            loading="lazy"
            {...(typeof props.src === "string" ? imageSize?.(props.src) : undefined)}
            {...props}
        />
    ),
    // Code blocks and wide tables scroll horizontally (styles/articles.css): tabIndex=0 lets a
    // keyboard user focus and scroll them (WCAG 2.1.1, axe scrollable-region-focusable).
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    pre: ({ node, ...props }) => <pre tabIndex={0} {...props} />,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    table: ({ node, ...props }) => <table tabIndex={0} {...props} />,
});

export interface ArticleBodyProps {
    markdown: string;
    /** Labels of the image modal, already translated by the server (`entryCover` messages). */
    imageLabels: CoverZoomProps["labels"];
    /** Size of an image from its address (`publicImageSize`); without it, no place is reserved. */
    imageSize?: (src: string) => ImageSize | undefined;
}

export function ArticleBody({ markdown, imageLabels, imageSize }: ArticleBodyProps) {
    return (
        <div className="article-body prose">
            <Markdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[[rehypeHighlight, HIGHLIGHT_OPTIONS], rehypeBodyImages]}
                components={componentsWith({ imageLabels, imageSize })}
            >
                {markdown}
            </Markdown>
        </div>
    );
}
