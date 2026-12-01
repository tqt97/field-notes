import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

type GitHubFile = { sha: string; content: string };
type ArticleExtension = "md" | "mdx";
type StoredArticle = {
  slug: string;
  markdown: string;
  extension: ArticleExtension;
  revision: string;
  sha?: string;
};
export type ArticleRevision = { filename: string; createdAt: string };

function validateSlug(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid article slug.");
}

function localPath(slug: string, extension: ArticleExtension = "md") {
  validateSlug(slug);
  const root = path.resolve(process.cwd(), "content/posts");
  const file = path.resolve(root, `${slug}.${extension}`);
  if (!file.startsWith(`${root}${path.sep}`)) throw new Error("Invalid article path.");
  return file;
}

function githubConfig() {
  const {
    GITHUB_TOKEN,
    GITHUB_OWNER,
    GITHUB_REPO,
    GITHUB_BRANCH = "main",
    GITHUB_CONTENT_PATH = "content/posts",
  } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_OWNER || !GITHUB_REPO)
    throw new Error("GitHub storage is missing required environment variables.");
  const base = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents`;
  const directory = GITHUB_CONTENT_PATH.replace(/^\/+|\/+$/g, "");
  const headers = {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  return { base, directory, branch: GITHUB_BRANCH, headers };
}

function githubFileUrl(base: string, directory: string, slug: string, extension: ArticleExtension = "md") {
  validateSlug(slug);
  const filePath = `${directory}/${slug}.${extension}`;
  return {
    filePath,
    url: `${base}/${filePath.split("/").map(encodeURIComponent).join("/")}`,
  };
}

async function readGitHubFile(slug: string, extension: ArticleExtension = "md") {
  const config = githubConfig();
  const { filePath, url } = githubFileUrl(config.base, config.directory, slug, extension);
  const response = await fetch(`${url}?ref=${encodeURIComponent(config.branch)}`, {
    headers: config.headers,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub lookup failed (${response.status}).`);
  const file = (await response.json()) as GitHubFile;
  return {
    sha: file.sha,
    filePath,
    extension,
    revision: file.sha,
    markdown: Buffer.from(file.content, "base64").toString("utf8"),
  };
}

async function writeGitHubFile(
  slug: string,
  markdown: string,
  sha?: string,
  extension: ArticleExtension = "md",
) {
  const config = githubConfig();
  const { filePath, url } = githubFileUrl(config.base, config.directory, slug, extension);
  const response = await fetch(url, {
    method: "PUT",
    headers: { ...config.headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `content: ${sha ? "update" : "publish"} ${slug}`,
      content: Buffer.from(markdown).toString("base64"),
      branch: config.branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!response.ok)
    throw new Error(`GitHub save failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
  return { destination: "github" as const, path: filePath };
}

export async function listStoredArticles(): Promise<StoredArticle[]> {
  if (process.env.ARTICLE_STORAGE === "github") {
    const config = githubConfig();
    const url = `${config.base}/${config.directory.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(config.branch)}`;
    const response = await fetch(url, { headers: config.headers });
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`GitHub list failed (${response.status}).`);
    const files = (await response.json()) as { name: string; type: string }[];
    return Promise.all(
      files
        .filter((file) => {
          const match = /^(.*)\.(md|mdx)$/.exec(file.name);
          return file.type === "file" && Boolean(match && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(match[1]));
        })
        .map(async ({ name }) => {
          const match = /^(.*)\.(md|mdx)$/.exec(name)!;
          const slug = match[1];
          const extension = match[2] as ArticleExtension;
          const article = await readGitHubFile(slug, extension);
          return article ? { slug, markdown: article.markdown, extension, revision: article.revision } : null;
        }),
    ).then((articles) => articles.filter((article): article is StoredArticle => article !== null));
  }

  const root = path.resolve(process.cwd(), "content/posts");
  let files: string[];
  try {
    files = await fs.readdir(root);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return Promise.all(
    files
      .filter((file) => {
        const match = /^(.*)\.(md|mdx)$/.exec(file);
        return Boolean(match && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(match[1]));
      })
      .map(async (file) => {
        const match = /^(.*)\.(md|mdx)$/.exec(file)!;
        return {
          slug: match[1],
          extension: match[2] as ArticleExtension,
          markdown: await fs.readFile(path.join(root, file), "utf8"),
          revision: "",
        };
      }),
  );
}

export async function readStoredArticle(slug: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    const markdown = await readGitHubFile(slug, "md");
    if (markdown)
      return {
        slug,
        markdown: markdown.markdown,
        extension: "md" as const,
        revision: markdown.revision,
        sha: markdown.sha,
      };
    const mdx = await readGitHubFile(slug, "mdx");
    return mdx
      ? { slug, markdown: mdx.markdown, extension: "mdx" as const, revision: mdx.revision, sha: mdx.sha }
      : null;
  }
  for (const extension of ["md", "mdx"] as const) {
    try {
      const markdown = await fs.readFile(localPath(slug, extension), "utf8");
      return { slug, markdown, extension, revision: createHash("sha256").update(markdown).digest("hex") };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return null;
}

export async function createArticle(slug: string, markdown: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    if (await readStoredArticle(slug)) throw new Error("An article with this slug already exists.");
    return writeGitHubFile(slug, markdown);
  }
  if (await readStoredArticle(slug)) throw new Error("An article with this slug already exists.");
  await fs.mkdir(path.dirname(localPath(slug)), { recursive: true });
  await fs.writeFile(localPath(slug), markdown, { encoding: "utf8", flag: "wx" });
  return { destination: "local" as const, path: path.relative(process.cwd(), localPath(slug)) };
}

export async function updateArticle(slug: string, markdown: string, expectedRevision?: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    const article = await readStoredArticle(slug);
    if (!article?.sha) throw new Error("Article not found.");
    if (expectedRevision && expectedRevision !== article.revision) throw new Error("Article conflict.");
    return writeGitHubFile(slug, markdown, article.sha, article.extension);
  }
  const article = await readStoredArticle(slug);
  if (!article) throw new Error("Article not found.");
  if (expectedRevision && expectedRevision !== article.revision) throw new Error("Article conflict.");
  const revisionDir = path.join(process.cwd(), ".data", "revisions", slug);
  await fs.mkdir(revisionDir, { recursive: true });
  await fs.writeFile(
    path.join(revisionDir, `${new Date().toISOString().replace(/[:.]/g, "-")}.md`),
    article.markdown,
    "utf8",
  );
  await fs.writeFile(localPath(slug, article.extension), markdown, "utf8");
  return {
    destination: "local" as const,
    path: path.relative(process.cwd(), localPath(slug, article.extension)),
  };
}

export async function listArticleRevisions(slug: string): Promise<ArticleRevision[]> {
  validateSlug(slug);
  const directory = path.join(process.cwd(), ".data", "revisions", slug);
  try {
    const files = await fs.readdir(directory);
    return files
      .filter((filename) => /^[\dTZ-]+\.md$/.test(filename))
      .sort((a, b) => b.localeCompare(a))
      .map((filename) => ({
        filename,
        createdAt: filename.slice(0, -3).replace(/T/, " ").replace(/-/g, ":"),
      }));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function restoreArticleRevision(slug: string, filename: string, expectedRevision?: string) {
  validateSlug(slug);
  if (!/^[\dTZ-]+\.md$/.test(filename)) throw new Error("Invalid revision filename.");
  const article = await readStoredArticle(slug);
  if (!article) throw new Error("Article not found.");
  if (expectedRevision && expectedRevision !== article.revision) throw new Error("Article conflict.");
  const revisionPath = path.join(process.cwd(), ".data", "revisions", slug, filename);
  const markdown = await fs.readFile(revisionPath, "utf8");
  const revisionDir = path.dirname(revisionPath);
  await fs.mkdir(revisionDir, { recursive: true });
  await fs.writeFile(
    path.join(revisionDir, `${new Date().toISOString().replace(/[:.]/g, "-")}.md`),
    article.markdown,
    "utf8",
  );
  await fs.writeFile(localPath(slug, article.extension), markdown, "utf8");
  return {
    destination: "local" as const,
    path: path.relative(process.cwd(), localPath(slug, article.extension)),
  };
}

export async function deleteArticle(slug: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    const config = githubConfig();
    const article = await readStoredArticle(slug);
    if (!article?.sha) throw new Error("Article not found.");
    const { url } = githubFileUrl(config.base, config.directory, slug, article.extension);
    const response = await fetch(url, {
      method: "DELETE",
      headers: { ...config.headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `content: delete ${slug}`,
        sha: article.sha,
        branch: config.branch,
      }),
    });
    if (!response.ok)
      throw new Error(`GitHub delete failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
    return {
      destination: "github" as const,
      path: `${config.directory}/${slug}.${article.extension}`,
    };
  }
  const article = await readStoredArticle(slug);
  if (!article) throw new Error("Article not found.");
  try {
    await fs.unlink(localPath(slug, article.extension));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new Error("Article not found.");
    throw error;
  }
  return {
    destination: "local" as const,
    path: path.relative(process.cwd(), localPath(slug, article.extension)),
  };
}
