import { ArrowDown, ArrowUpRight, Layers3 } from "lucide-react";
import "./home.css";
import { PostExplorer } from "@/components/PostExplorer";
import { ScrollToTop } from "@/components/ReadingTools";
import { SiteShell } from "@/components/SiteShell";
import { getPosts } from "@/lib/posts";

export const revalidate = 60;

export default async function Home() {
  const posts = await getPosts();
  const categories = [...new Set(posts.map((post) => post.category))];
  const latest = posts[0];
  return (
    <SiteShell>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="issue-label">
              <span>tqt97.blog</span>
              <span>Số 01 / 2026</span>
            </div>
            <h1>
              Những điều tôi muốn nhớ lại
              <br />
              <em>khi xây phần mềm.</em>
            </h1>
            <p>
              Những bài viết dài về software, database và những quyết định không thể nhìn thấy từ bên ngoài.
              Ghi chép kỹ thuật, được viết để đọc chậm và dùng lại.
            </p>
            <div className="hero-actions">
              <a href="#articles" className="hero-cta">
                Đọc bài viết <ArrowDown size={16} />
              </a>
              <a href="/feed.xml" className="hero-text-link">
                Theo dõi qua RSS <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
          <div className="hero-feature" aria-label="Bài viết mới nhất">
            <div className="feature-kicker">BÀI NỔI BẬT / {latest?.category ?? "BÀI VIẾT"}</div>
            <div className="feature-index">01</div>
            <h2>{latest?.title ?? "Những ghi chép về phần mềm"}</h2>
            <p>{latest?.description ?? "Những bài viết được viết để đọc chậm và dùng lại."}</p>
            {latest && (
              <a href={`/blog/${latest.slug}`} className="feature-link">
                Đọc bài <ArrowUpRight size={16} />
              </a>
            )}
            <div className="feature-rule" />
            <span className="feature-note">Phần mềm / Hệ thống / Thực hành</span>
          </div>
        </div>
        <div className="hero-bottom">
          <span>Ghi chép từ việc xây, sửa và hiểu hệ thống.</span>
          <span>{String(posts.length).padStart(2, "0")} bài viết</span>
        </div>
      </section>
      <section id="articles" className="articles-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">LƯU TRỮ BÀI VIẾT</p>
            <h2>Bài viết mới</h2>
          </div>
          <div className="section-status">
            <span>
              <Layers3 size={14} /> {posts.length} bài viết
            </span>
            <span>
              <span>{categories.length} chủ đề</span>
            </span>
          </div>
        </div>
        {latest && (
          <p className="latest-note">
            <span>Mới nhất</span> {latest.title}
          </p>
        )}
        <PostExplorer posts={posts} />
      </section>
      <ScrollToTop />
    </SiteShell>
  );
}
