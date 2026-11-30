---
title: "Một checklist PHP code review thực dụng"
description: "Những câu hỏi nhỏ giúp review PHP rõ ràng hơn, từ input validation đến side effect và testability."
date: "2026-11-29"
category: "PHP"
tags: ["php", "code-review", "clean-code"]
cover: "/images/php-review.svg"
published: true
---

## Review để hiểu thay đổi

Code review không phải cuộc thi tìm lỗi. Mục tiêu đầu tiên là xác nhận thay đổi đáp ứng yêu cầu, giữ được hành vi mong muốn và dễ bảo trì.

### Bắt đầu từ ngữ cảnh

Đọc mô tả task, acceptance criteria và phạm vi ảnh hưởng trước khi xem từng dòng. Nếu thiếu ngữ cảnh, hãy hỏi thay vì suy đoán.

## Các câu hỏi nên dùng

- Input có được validate và normalize chưa?
- Có trường hợp `null`, chuỗi rỗng hoặc danh sách rỗng không?
- Thay đổi có side effect nào không rõ ràng?
- Nhánh lỗi có trả về thông báo đủ hữu ích không?
- Có test cho nhánh quan trọng và trường hợp biên không?

```php
function findActiveUser(array $users, int $userId): ?array
{
    foreach ($users as $user) {
        if ($user['id'] === $userId && $user['active'] === true) {
            return $user;
        }
    }

    return null;
}
```

## Viết comment có thể hành động

Nêu vấn đề, tác động và gợi ý hướng xử lý. Tách lỗi bắt buộc sửa khỏi câu hỏi hoặc đề xuất cải thiện nhỏ.
