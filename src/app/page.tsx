import { ArrowDown } from "lucide-react";
import "./home.css";
import { PostExplorer } from "@/components/PostExplorer";
import { SiteShell } from "@/components/SiteShell";
import { getPosts, toPostSummary } from "@/lib/posts";

export const revalidate = 60;

export default async function Home() {
  const posts = (await getPosts()).map(toPostSummary);
  return (
    <SiteShell>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <span /> GHI CHÉP VỀ CÔNG NGHỆ & CÔNG VIỆC
            </div>
            <h1>
              Viết để hiểu.
              <br />
              <em>Chia sẻ để cùng tiến.</em>
            </h1>
            <p>
              Những ghi chép thực tế về phần mềm, nghề phát triển sản phẩm và những điều đáng lưu giữ trên
              hành trình làm nghề.
            </p>
            <a href="#articles" className="hero-cta">
              Khám phá bài viết <ArrowDown size={16} />
            </a>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-note">
              <span className="note-kicker">FIELDNOTE / 001</span>
              <span className="note-line" />
              <span className="note-script">
                Make it
                <br />
                understandable.
              </span>
              <span className="note-foot">GHI LẠI ĐIỀU HỮU ÍCH</span>
            </div>
            <div className="hero-spark">✳</div>
            <div className="hero-number">01 — 12</div>
          </div>
        </div>
        <div className="hero-bottom">
          <span>Ý tưởng nhỏ, giá trị dài lâu</span>
          <span>ĐỌC · HỌC · LÀM</span>
        </div>
      </section>
      <section id="articles" className="articles-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">THƯ VIỆN BÀI VIẾT</p>
            <h2>Góc đọc của bạn</h2>
          </div>
          <p className="section-intro">
            Tìm một chủ đề, chọn một ý tưởng
            <br />
            và bắt đầu từ nơi bạn đang đứng.
          </p>
        </div>
        <PostExplorer posts={posts} />
      </section>
    </SiteShell>
  );
}
