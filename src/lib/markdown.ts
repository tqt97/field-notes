import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeStringify from "rehype-stringify";
import rehypeHighlight from "rehype-highlight";

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, string | string[] | undefined>;
  children?: HastNode[];
};

function textContent(node: HastNode): string {
  return node.value ?? node.children?.map(textContent).join("") ?? "";
}

function stripPrefix(node: HastNode, length: number): number {
  if (node.type === "text" && node.value) {
    const removed = Math.min(length, node.value.length);
    node.value = node.value.slice(removed);
    return length - removed;
  }

  let remaining = length;
  for (const child of node.children ?? []) {
    if (remaining === 0) break;
    remaining = stripPrefix(child, remaining);
  }
  return remaining;
}

function rehypeCallouts() {
  return (tree: HastNode) => {
    const visit = (node: HastNode) => {
      if (node.tagName === "blockquote") {
        const firstParagraph = node.children?.find((child) => child.tagName === "p");
        const marker = firstParagraph?.tagName === "p"
          ? /^\[!(NOTE|IMPORTANT|WARNING)\]\s*/i.exec(textContent(firstParagraph))
          : null;

        if (marker && firstParagraph) {
          const kind = marker[1].toLowerCase();
          stripPrefix(firstParagraph, marker[0].length);
          node.properties ??= {};
          node.properties.className = ["callout", `callout-${kind}`];
        }
      }

      node.children?.forEach(visit);
    };

    visit(tree);
  };
}

export async function renderMarkdown(markdown: string) {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeCallouts)
    .use(rehypeSlug)
    .use(rehypeHighlight, {
      detect: true,
      subset: [
        "php",
        "javascript",
        "typescript",
        "jsx",
        "tsx",
        "bash",
        "json",
        "sql",
        "html",
        "css",
        "yaml",
        "python",
        "rust",
        "diff",
      ],
    })
    .use(rehypeAutolinkHeadings, { behavior: "wrap" })
    .use(rehypeStringify)
    .process(markdown);
  return String(file);
}
function slugifyHeading(text: string, used: Map<string, number>) {
  const base = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
  const count = used.get(base) ?? 0;
  used.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}
export function makeToc(markdown: string) {
  const used = new Map<string, number>();
  return markdown.split(/\r?\n/).flatMap((line) => {
    const match = /^(#{2,3})\s+(.+)$/.exec(line);
    if (!match) return [];
    const text = match[2].replace(/[*_`~]/g, "").trim();
    return [
      {
        depth: match[1].length,
        text,
        id: slugifyHeading(text, used),
      },
    ];
  });
}
