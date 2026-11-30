---
title: "Tối ưu trang blog Next.js từ những bước cơ bản"
description: "Giữ trang đọc nhanh bằng HTML render phía server, ảnh có kích thước phù hợp và JavaScript vừa đủ."
date: "2026-11-26"
category: "Frontend"
tags: ["nextjs", "performance", "frontend"]
cover: "/images/performance.svg"
published: true
---

## Render nội dung ngay trên server

Bài viết Markdown có thể được chuyển thành HTML ở build time hoặc server. Người đọc nhận được nội dung sớm mà không cần chờ một ứng dụng client tải dữ liệu bài viết.

### Tối ưu ảnh theo kích thước hiển thị

Chọn kích thước gần với khung hiển thị, nén ảnh và khai báo `width`/`height` hoặc aspect ratio để tránh layout shift.

```tsx
<Image src="/images/performance.svg" alt="Minh họa hiệu năng với đồng hồ tốc độ màu xanh" width={1200} height={630} />
```

## Đo trước khi tối ưu

Kiểm tra LCP, CLS và lượng JavaScript thực sự tải trên trang. Ưu tiên cải thiện bottleneck quan sát được thay vì thêm thư viện theo cảm tính.
