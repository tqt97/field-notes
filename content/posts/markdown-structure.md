---
title: "Tổ chức thư viện bài Markdown dễ mở rộng"
description: "Frontmatter nhất quán, slug ổn định và cách gom nội dung để blog dễ tìm kiếm."
date: "2026-11-25"
category: "Markdown"
tags: ["markdown", "content", "workflow"]
cover: "/images/markdown.svg"
published: true
---

## Nội dung nên có schema nhỏ, rõ

Mỗi bài nên có title, description, ngày đăng, category, tags và trạng thái. Các trường này phục vụ index, SEO và điều hướng.

### Đừng thay slug sau khi đã chia sẻ

Slug là địa chỉ ổn định của bài. Nếu buộc phải đổi, hãy thêm redirect từ đường dẫn cũ để giữ liên kết và tín hiệu tìm kiếm.

## Tách bài thành thư mục

Với blog nhỏ, một file mỗi bài trong `content/posts` dễ quản lý. Có thể chia theo năm hoặc chuyên mục khi số lượng tăng, miễn là loader hỗ trợ nhất quán.
