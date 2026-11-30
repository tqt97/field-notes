---
title: "Đọc transaction qua một ví dụ chuyển tiền"
description: "Hiểu atomicity, rollback và vì sao thứ tự thao tác trong transaction quan trọng."
date: "2026-11-27"
category: "Database"
tags: ["mysql", "transaction", "database"]
cover: "/images/database.svg"
published: true
---

## Một nghiệp vụ cần tính toàn vẹn

Chuyển tiền cần trừ tài khoản nguồn và cộng tài khoản đích như một đơn vị. Nếu một bước thất bại, cả hai thay đổi cần được hoàn tác.

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE id = 10;
UPDATE accounts SET balance = balance + 500 WHERE id = 20;
COMMIT;
```

### Kiểm tra điều kiện trước khi ghi

Đảm bảo tài khoản tồn tại, đủ số dư và các cập nhật tác động đúng số hàng. Dùng khóa phù hợp nếu nhiều giao dịch đồng thời có thể tranh chấp.

## Transaction không thay thế thiết kế

Transaction giúp nhóm thay đổi trong database, nhưng không tự làm cho thao tác gửi email hoặc gọi API ngoài trở nên rollback được.
