import fs from "node:fs/promises";
import path from "node:path";

export async function saveArticle(slug: string, markdown: string) {
  if (process.env.ARTICLE_STORAGE === "github") {
    const {
      GITHUB_TOKEN,
      GITHUB_OWNER,
      GITHUB_REPO,
      GITHUB_BRANCH = "main",
      GITHUB_CONTENT_PATH = "content/posts",
    } = process.env;
    if (!GITHUB_TOKEN || !GITHUB_OWNER || !GITHUB_REPO)
      throw new Error("GitHub storage is missing required environment variables.");
    const filePath = `${GITHUB_CONTENT_PATH.replace(/^\/+|\/+$/g, "")}/${slug}.md`;
    const api = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath.split("/").map(encodeURIComponent).join("/")}`;
    const headers = {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const check = await fetch(`${api}?ref=${encodeURIComponent(GITHUB_BRANCH)}`, { headers });
    let sha: string | undefined;
    if (check.ok) sha = (await check.json()).sha;
    else if (check.status !== 404) throw new Error(`GitHub lookup failed (${check.status}).`);
    const result = await fetch(api, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `content: publish ${slug}`,
        content: Buffer.from(markdown).toString("base64"),
        branch: GITHUB_BRANCH,
        ...(sha ? { sha } : {}),
      }),
    });
    if (!result.ok)
      throw new Error(`GitHub save failed (${result.status}): ${(await result.text()).slice(0, 300)}`);
    return { destination: "github", path: filePath };
  }
  const root = path.resolve(process.cwd(), "content/posts");
  const file = path.resolve(root, `${slug}.md`);
  if (!file.startsWith(`${root}${path.sep}`)) throw new Error("Invalid article path.");
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(file, markdown, { encoding: "utf8", flag: "wx" });
  return { destination: "local", path: path.relative(process.cwd(), file) };
}
