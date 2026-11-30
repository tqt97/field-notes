---
title: "Thiết kế lỗi API hữu ích cho cả người và máy"
description: "Một format lỗi nhất quán giúp client phản hồi đúng và đội ngũ debug nhanh hơn."
date: "2026-11-22"
category: "API"
tags: ["api", "http", "error-handling"]
cover: "/images/api.svg"
published: true
---

## Tách mã lỗi khỏi câu chữ

Client cần mã ổn định để quyết định cách xử lý; người dùng cần thông điệp dễ hiểu. Đừng buộc ứng dụng so sánh nguyên văn câu tiếng Việt.

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Dữ liệu chưa hợp lệ.",
    "fields": { "email": ["Email không đúng định dạng."] }
  }
}
```

### Chọn HTTP status đúng ngữ nghĩa

Phân biệt lỗi xác thực, phân quyền, dữ liệu không hợp lệ, tài nguyên không tồn tại và xung đột trạng thái.

## Không trả stack trace ra client

Thông tin kỹ thuật nên nằm trong log có request ID; response công khai chỉ giữ chi tiết cần thiết cho client.
