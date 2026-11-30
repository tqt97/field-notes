---
title: "Làm queue Laravel đáng tin cậy hơn"
description: "Retry, timeout, idempotency và cách nghĩ về job có thể chạy lại nhiều lần."
date: "2026-11-28"
category: "Laravel"
tags: ["laravel", "queue", "reliability"]
cover: "/images/queue.svg"
published: true
---

## Queue không đảm bảo chạy đúng một lần

Một job có thể được chạy lại nếu worker gặp sự cố hoặc không xác nhận hoàn thành. Hãy thiết kế xử lý theo hướng an toàn khi lặp.

### Dùng idempotency key

Gắn định danh nghiệp vụ ổn định vào tác vụ, rồi lưu trạng thái đã xử lý để lần retry không tạo trùng giao dịch hoặc thông báo.

```php
public function handle(): void
{
    if (ProcessedEvent::whereKey($this->eventId)->exists()) {
        return;
    }

    DB::transaction(function () {
        $this->applyBusinessChange();
        ProcessedEvent::create(['id' => $this->eventId]);
    });
}
```

## Căn chỉnh timeout

Thời gian timeout của job, worker và visibility timeout của queue cần phối hợp để không có hai worker cùng xử lý một tác vụ quá lâu.

## Theo dõi thất bại

Ghi log có context, thiết lập retry hợp lý và có quy trình kiểm tra failed jobs. Retry vô hạn thường chỉ che giấu lỗi dữ liệu.
