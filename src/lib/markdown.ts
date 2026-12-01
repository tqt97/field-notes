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
type TocItem = { depth: number; text: string; id: string };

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
        const marker =
          firstParagraph?.tagName === "p"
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

function isSafeMarkdownUrl(value: string) {
  const url = value.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  if (!url || url.startsWith("//")) return false;
  if (/^(https?:|mailto:|tel:|#)/i.test(url)) return true;
  if (/^[a-z][a-z\d+.-]*:/i.test(url)) return false;
  return true;
}

function rehypeSafeUrls() {
  return (tree: HastNode) => {
    const visit = (node: HastNode) => {
      if (node.properties) {
        for (const key of ["href", "src"]) {
          const value = node.properties[key];
          if (typeof value === "string" && !isSafeMarkdownUrl(value)) delete node.properties[key];
        }
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

function rehypeScrollableTables() {
  return (tree: HastNode) => {
    const visit = (node: HastNode) => {
      if (!node.children?.length) return;
      const nextChildren: HastNode[] = [];
      for (const child of node.children) {
        visit(child);
        if (child.tagName === "table") {
          nextChildren.push({
            type: "element",
            tagName: "div",
            properties: { className: ["table-scroll"] },
            children: [child],
          });
        } else {
          nextChildren.push(child);
        }
      }
      node.children = nextChildren;
    };

    visit(tree);
  };
}

function markdownProcessor() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeCallouts)
    .use(rehypeSafeUrls)
    .use(rehypeScrollableTables)
    .use(rehypeSlug);
}

function rehypeCollectToc(items: TocItem[]) {
  return (tree: HastNode) => {
    const visit = (node: HastNode) => {
      if (node.tagName === "h2" || node.tagName === "h3") {
        const id = node.properties?.id;
        if (typeof id === "string")
          items.push({ depth: node.tagName === "h2" ? 2 : 3, text: textContent(node).trim(), id });
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

export async function renderMarkdown(markdown: string) {
  const toc: TocItem[] = [];
  const file = await markdownProcessor()
    .use(rehypeCollectToc, toc)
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
  return { html: String(file), toc };
}
