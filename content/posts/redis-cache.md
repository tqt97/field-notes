---
title: "Redis cache: chọn dữ liệu và thời hạn hợp lý"
description: "Cache hữu ích khi có chiến lược invalidation, key rõ nghĩa và TTL dựa trên nghiệp vụ."
date: "2026-11-23"
category: "Backend"
tags: ["redis", "cache", "backend"]
cover: "/images/cache.svg"
published: true
---

## Cache dữ liệu có chi phí đọc cao

Ưu tiên dữ liệu có thể tính lại, được truy cập thường xuyên và ít thay đổi trong khoảng thời gian phù hợp.

### Đặt key có cấu trúc

Key nên mô tả loại dữ liệu và phiên bản liên quan, ví dụ `profile:{userId}:v2`. Tránh key khó truy ngược khi cần xóa hoặc quan sát.

```php
$key = "dashboard:user:{$userId}:v1";
return Cache::remember($key, now()->addMinutes(5), fn () => $this->buildDashboard($userId));
```

## Thiết kế đường invalidation

TTL là lớp bảo vệ cuối. Khi dữ liệu thay đổi, xác định rõ key nào cần xóa hoặc cập nhật để không phục vụ dữ liệu cũ quá lâu.
