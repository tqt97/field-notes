---
title: "Bảo vệ trang admin nội bộ tối thiểu"
description: "Cookie bảo mật, mật khẩu mạnh, rate limit và nguyên tắc giữ secret ngoài source."
date: "2026-11-21"
category: "Bảo mật"
tags: ["security", "admin", "web"]
cover: "/images/security.svg"
published: true
---

## Secret không thuộc về repository

Mật khẩu và token cần nằm trong biến môi trường của môi trường triển khai. Nếu token đã bị commit, hãy thu hồi và tạo token mới.

### Giảm rủi ro đăng nhập

Dùng cookie HttpOnly, Secure trên HTTPS và SameSite phù hợp. Thêm giới hạn số lần đăng nhập, cân nhắc MFA nếu admin tiếp xúc Internet công khai.

```http
Set-Cookie: session=...; HttpOnly; Secure; SameSite=Lax; Path=/
```

## Phân quyền token GitHub

Chỉ cấp quyền ghi nội dung cho repository cần dùng; không dùng token có quyền quản trị toàn tài khoản.
