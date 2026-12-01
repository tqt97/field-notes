# Markdown Blog Starter

Blog Markdown có trang admin tự quản lý, thiết kế đọc bài gọn nhẹ, hỗ trợ deploy lên Vercel hoặc VPS.

## Tính năng

- Blog lấy nội dung từ `content/posts/*.md` với frontmatter.
- Trang admin `/admin`: danh sách bài viết, tìm kiếm, tạo/sửa/xóa; thanh công cụ chèn nhanh cú pháp Markdown và xem trước nội dung.
- Hai chế độ lưu bài: ghi file vào thư mục local trên VPS hoặc commit file vào GitHub để Vercel tự build.
- SEO: title/description riêng, Open Graph, Twitter Card, canonical metadata base, sitemap.xml, robots.txt, BlogPosting JSON-LD.
- UX đọc: TOC heading H2/H3, progress bar, nút lên đầu trang, thời gian đọc, tag/category, bài liên quan, responsive.
- TOC bám theo heading đang đọc, highlight active rõ ràng; progress bar mảnh 2px.
- GFM: bảng, task list, strikethrough; code fence có highlight (PHP, JS/TS, SQL, Bash, JSON, HTML/CSS, YAML, Python, Rust...).
- Dark mode theo cài đặt thiết bị hoặc nút chuyển theme.
- Tìm kiếm bài, lọc category và tag, phân trang phía client; sort và số bài mỗi trang cấu hình tại `src/lib/blog-config.ts`.
- RSS tại `/feed.xml`; thời gian hiển thị theo `Asia/Ho_Chi_Minh` và locale `vi-VN`.
- Đếm từ; điều hướng bài trước/sau cùng category; tags có thể nhấn để lọc; bài liên quan.
- Trang chủ responsive với hero technical và timeline bài viết; cover là tính năng opt-in và mặc định tắt.

## Chạy local

Yêu cầu Node.js 20.9+.

```bash
npm install
cp .env.example .env.local
```

Đặt `ADMIN_PASSWORD` trong `.env.local`, sau đó:

```bash
npm run dev
```

Mở `http://localhost:3000` và `http://localhost:3000/admin`. Mặc định `ARTICLE_STORAGE=local`; bài viết được quản lý trong `content/posts`. Bài mẫu nằm tại `content/posts/welcome.md`.

## Cấu hình lưu bài

### Local / VPS

```env
ARTICLE_STORAGE=local
ADMIN_PASSWORD=<chuỗi ngẫu nhiên dài>
SITE_URL=https://blog.example.com
IMAGE_HOSTS=images.example.com,cdn.example.com
ENABLE_COVERS=false
ENABLE_SOCIAL_IMAGES=true
```

Khi tạo, sửa hoặc xóa bài, server thay đổi file Markdown trong `content/posts/<slug>.md`. Thư mục này cần quyền ghi cho user chạy ứng dụng và phải nằm trên ổ đĩa persistent. Nếu dùng container, mount volume cho thư mục nội dung để file không mất khi container được thay thế.

### GitHub / Vercel

```env
ARTICLE_STORAGE=github
ADMIN_PASSWORD=<chuỗi ngẫu nhiên dài>
GITHUB_TOKEN=<fine-grained token>
GITHUB_OWNER=<owner hoặc organization>
GITHUB_REPO=<repository>
GITHUB_BRANCH=main
GITHUB_CONTENT_PATH=content/posts
SITE_URL=https://blog.example.com
IMAGE_HOSTS=images.example.com,cdn.example.com
ENABLE_COVERS=false
ENABLE_SOCIAL_IMAGES=true
```

Tạo GitHub fine-grained personal access token chỉ có quyền **Contents: Read and write** cho repo blog. Lưu token trong Vercel Project → Settings → Environment Variables; không đưa token vào client hoặc Git. Admin đọc danh sách/bài viết qua GitHub Contents API; thao tác tạo, sửa và xóa tạo commit cho `content/posts/<slug>.md`, rồi push sẽ kích hoạt deployment theo cấu hình Git của Vercel. Chọn quyền GitHub tối thiểu có thể dùng được trong tổ chức của bạn. Nếu cover dùng host ngoài, khai báo danh sách hostname HTTPS được phép trong `IMAGE_HOSTS`, phân cách bằng dấu phẩy; ảnh trong `public/` không cần cấu hình này.

Vercel Functions không ghi bền vững được vào source/deployment filesystem. Vì vậy không bật `ARTICLE_STORAGE=local` trên Vercel để lưu nội dung; chọn `github`. Filesystem ghi được của function chỉ là `/tmp` tạm thời.

## Frontmatter bài viết

```yaml
---
title: "Tiêu đề bài"
description: "Mô tả súc tích cho kết quả tìm kiếm và chia sẻ."
date: "2026-11-30"
updated: "2026-11-30"
category: "Laravel"
tags: ["php", "laravel"]
cover: "/images/cover.jpg"
published: true
---
```

Admin hỗ trợ quản lý title, description, date, category, tags, trạng thái `published` và ngày `updated`. Cover trong trang được tắt mặc định bằng `ENABLE_COVERS=false`; ảnh vẫn được dùng cho Open Graph/Twitter khi `ENABLE_SOCIAL_IMAGES=true`. Ảnh remote cần hostname trong `IMAGE_HOSTS`. Nội dung Markdown render phía server; ảnh nội dung nên có alt text.

## Ngày, giờ và SEO

Frontmatter dùng ngày ISO `YYYY-MM-DD`. Giao diện định dạng ngày với locale `vi-VN` và múi giờ `Asia/Ho_Chi_Minh`; RSS chuyển ngày đăng thành RFC 822. Đặt `SITE_URL` chính xác trước deploy để canonical, Open Graph URL, sitemap và RSS feed trỏ về domain thật.

SEO có metadata theo bài, canonical, Open Graph/Twitter Cards, BlogPosting JSON-LD, robots và sitemap. Viết title riêng có ý nghĩa, description ngắn phản ánh nội dung, slug ổn định, heading đúng cấp; ảnh cover nên có kích thước/alt phù hợp. Bổ sung tên tác giả/brand thực tế trong layout và JSON-LD trước khi public.

## Khám phá nội dung

Trang chủ có tìm theo title, mô tả, nội dung và tag; lọc category/tag; phân trang theo `BLOG_CONFIG.listing.pageSize`. Tag trong trang bài viết dẫn về blog và áp dụng bộ lọc. Bài trước/sau được chọn theo ngày trong cùng category. Search/filter chạy phía client trên danh sách đã tải; với hàng nghìn bài, chuyển sang tìm kiếm server-side hoặc index chuyên dụng.

## Giao diện và khả năng truy cập

Theme tối/sáng có nút đổi và mặc định theo cài đặt thiết bị. Layout điều chỉnh cho mobile, tablet và desktop; có trạng thái focus, label bộ lọc, nút điều hướng có accessible name và hỗ trợ `prefers-reduced-motion`. Màu nền/chữ dùng cặp tương phản cao; kiểm tra lại palette sau khi thay thương hiệu.

## Deploy VPS (Node.js)

```bash
npm ci
npm run build
```

Chạy `npm start` dưới process manager (PM2/systemd), reverse proxy qua Nginx/Caddy và bật HTTPS. Cấp quyền ghi thư mục `content/posts`, cấu hình `.env` trên server, sao lưu cả thư mục bài viết. Sau khi lưu bài local, Next.js cập nhật nội dung theo thời gian revalidation; nếu môi trường Node cluster, dùng cùng thư mục persistent cho các instance.

## Deploy Vercel

1. Push repo lên GitHub và import repo vào Vercel.
2. Thêm các biến môi trường GitHub mode ở trên cho Production (và Preview nếu cần).
3. Đảm bảo `GITHUB_BRANCH` là nhánh production được Vercel theo dõi.
4. Deploy. Vào `/admin`, đăng nhập và đăng bài; commit mới sẽ tạo deployment.

## Hạn chế và phần cần cấu hình trước khi dùng công khai

- Admin dùng một mật khẩu chung trong biến môi trường, session cookie HttpOnly/SameSite với hạn 7 ngày; không có quản lý user/đổi mật khẩu.
- Local mode nên dùng trên VPS đơn server. Để dùng nhiều instance, cần shared persistent volume hoặc storage dùng chung.
- API hiện chỉ tạo bài mới, không sửa/xóa và không ghi đè slug đã tồn tại.
- Blog mặc định public và bài có `published: false` bị ẩn.
- Bổ sung thông tin thương hiệu/author trong JSON-LD và layout trước khi phát hành chính thức.

## Cấu trúc

```text
content/posts/       Markdown posts
src/app/             Routes, metadata, API, sitemap, robots
src/components/      Blog reading tools and admin editor
src/lib/              Post loader, Markdown renderer, auth, storage adapters
public/images/        Cover minh họa SVG nhẹ cho bài mẫu
```

## Bài mẫu

Repo đi kèm 12 bài minh họa trong nhiều danh mục (PHP, Laravel, Database, Frontend, Markdown, Design, Backend, API, Security, Kỹ năng) cùng một bài welcome. Nội dung là mẫu để chỉnh sửa/thay thế trước khi public; cover là SVG tự tạo, tải nhanh và không phụ thuộc dịch vụ ảnh ngoài.
