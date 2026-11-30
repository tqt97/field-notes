import fs from "node:fs/promises";
import path from "node:path";

type GitHubFile = { sha: string; content: string };
type StoredArticle = { slug: string; markdown: string };

function validateSlug(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid article slug.");
}

function localPath(slug: string) {
  validateSlug(slug);
  const root = path.resolve(process.cwd(), "content/posts");
  const file = path.resolve(root, `${slug}.md`);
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

function githubFileUrl(base: string, directory: string, slug: string) {
  validateSlug(slug);
  const filePath = `${directory}/${slug}.md`;
  return {
    filePath,
    url: `${base}/${filePath.split("/").map(encodeURIComponent).join("/")}`,
  };
}

async function readGitHubFile(slug: string) {
  const config = githubConfig();
  const { filePath, url } = githubFileUrl(config.base, config.directory, slug);
  const response = await fetch(`${url}?ref=${encodeURIComponent(config.branch)}`, {
    headers: config.headers,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub lookup failed (${response.status}).`);
  const file = (await response.json()) as GitHubFile;
  return {
    sha: file.sha,
    filePath,
    markdown: Buffer.from(file.content, "base64").toString("utf8"),
  };
}

async function writeGitHubFile(slug: string, markdown: string, sha?: string) {
  const config = githubConfig();
  const { filePath, url } = githubFileUrl(config.base, config.directory, slug);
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
        .filter((file) => file.type === "file" && file.name.endsWith(".md"))
        .map(async ({ name }) => {
          const slug = name.slice(0, -3);
          const article = await readGitHubFile(slug);
          return article ? { slug, markdown: article.markdown } : null;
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
      .filter((file) => file.endsWith(".md"))
      .map(async (file) => ({
        slug: file.slice(0, -3),
        markdown: await fs.readFile(path.join(root, file), "utf8"),
      })),
  );
}

export async function readStoredArticle(slug: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    const article = await readGitHubFile(slug);
    return article ? { slug, markdown: article.markdown } : null;
  }
  try {
    return { slug, markdown: await fs.readFile(localPath(slug), "utf8") };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function createArticle(slug: string, markdown: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    if (await readGitHubFile(slug)) throw new Error("An article with this slug already exists.");
    return writeGitHubFile(slug, markdown);
  }
  await fs.mkdir(path.dirname(localPath(slug)), { recursive: true });
  await fs.writeFile(localPath(slug), markdown, { encoding: "utf8", flag: "wx" });
  return { destination: "local" as const, path: path.relative(process.cwd(), localPath(slug)) };
}

export async function updateArticle(slug: string, markdown: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    const article = await readGitHubFile(slug);
    if (!article) throw new Error("Article not found.");
    return writeGitHubFile(slug, markdown, article.sha);
  }
  if (!(await readStoredArticle(slug))) throw new Error("Article not found.");
  await fs.writeFile(localPath(slug), markdown, "utf8");
  return { destination: "local" as const, path: path.relative(process.cwd(), localPath(slug)) };
}

export async function deleteArticle(slug: string) {
  validateSlug(slug);
  if (process.env.ARTICLE_STORAGE === "github") {
    const config = githubConfig();
    const article = await readGitHubFile(slug);
    if (!article) throw new Error("Article not found.");
    const { url } = githubFileUrl(config.base, config.directory, slug);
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
    return { destination: "github" as const, path: article.filePath };
  }
  try {
    await fs.unlink(localPath(slug));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new Error("Article not found.");
    throw error;
  }
  return { destination: "local" as const, path: path.relative(process.cwd(), localPath(slug)) };
}
