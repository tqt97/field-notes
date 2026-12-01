import { ArrowDown, ArrowUpRight, Braces, Layers3, Terminal } from "lucide-react";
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
            <div className="eyebrow">
              <span className="status-dot" /> KHO KIẾN THỨC
            </div>
            <h1>
              Hiểu rõ hơn những hệ thống
              <br />
              <em>vốn rất phức tạp.</em>
            </h1>
            <p>
              Những bài viết về công nghệ, sản phẩm và cách các hệ thống thực sự vận hành. Cùng nhìn vào bối
              cảnh, lựa chọn và đánh đổi phía sau mỗi quyết định.
            </p>
            <div className="hero-actions">
              <a href="#articles" className="hero-cta">
                Xem các bài viết <ArrowDown size={16} />
              </a>
              <a href="/feed.xml" className="hero-text-link">
                Theo dõi qua RSS <ArrowUpRight size={15} />
              </a>
            </div>
            <div className="hero-meta" aria-label="Thông tin hệ thống">
              <span>HỆ THỐNG://FIELDNOTES</span>
              <span>TRẠNG THÁI: ĐANG HOẠT ĐỘNG</span>
              <span>NGÔN NGỮ: TIẾNG VIỆT</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-console">
              <div className="console-bar">
                <span className="console-lights">
                  <i />
                  <i />
                  <i />
                </span>
                <span>fieldnotes / bài viết</span>
                <span className="console-live">● ĐANG CHẠY</span>
              </div>
              <div className="console-body">
                <div className="console-command">
                  <span>$</span> cat ./dieu-chung-ta-luu-lai.md
                </div>
                <div className="console-output">
                  <span>01</span>
                  <p>những quyết định phía sau công nghệ</p>
                </div>
                <div className="console-output">
                  <span>02</span>
                  <p>những đánh đổi thường bị bỏ quên</p>
                </div>
                <div className="console-output">
                  <span>03</span>
                  <p>những hệ thống cần được hiểu rõ</p>
                </div>
                <div className="console-divider" />
                <div className="console-stats">
                  <div>
                    <strong>{String(posts.length).padStart(2, "0")}</strong>
                    <span>bài viết</span>
                  </div>
                  <div>
                    <strong>{String(categories.length).padStart(2, "0")}</strong>
                    <span>chủ đề</span>
                  </div>
                  <div>
                    <strong>∞</strong>
                    <span>câu hỏi còn lại</span>
                  </div>
                </div>
                <div className="console-prompt">
                  <span>fieldnotes@local:~$</span> <i>_</i>
                </div>
              </div>
            </div>
            <div className="hero-grid-mark">
              <Braces size={18} />
              <span>XÂY DỰNG / SUY NGHĨ / CHIA SẺ</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom">
          <span>
            <Terminal size={13} /> Kho lưu trữ công nghệ luôn được cập nhật
          </span>
          <span>
            CUỘN ĐỂ XEM <ArrowDown size={13} />
          </span>
        </div>
      </section>
      <section id="articles" className="articles-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">
              <span /> DANH MỤC BÀI VIẾT
            </p>
            <h2>Những bài viết đáng lưu lại.</h2>
          </div>
          <div className="section-status">
            <span>
              <Layers3 size={14} /> {posts.length} bài viết đã đăng
            </span>
            <span>
              <Braces size={14} /> {categories.length} danh mục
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
