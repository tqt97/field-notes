---
title: "Chọn test cho ứng dụng Laravel thực tế"
description: "Tách unit và feature test theo ranh giới hành vi để test nhanh mà vẫn bắt được lỗi nghiệp vụ."
date: "2026-11-20"
category: "Laravel"
tags: ["laravel", "testing", "php"]
cover: "/images/testing.svg"
published: true
---

## Test hành vi nhìn từ bên ngoài

Feature test phù hợp khi cần xác nhận route, middleware, validation, database và response hoạt động cùng nhau.

```php
public function test_user_can_view_own_profile(): void
{
    $user = User::factory()->create();

    $this->actingAs($user)
        ->getJson('/api/profile')
        ->assertOk()
        ->assertJsonPath('data.id', $user->id);
}
```

### Giữ unit test tập trung

Unit test tốt cho logic thuần, quy tắc tính toán và nhánh phức tạp. Không cần mock mọi đối tượng nếu một feature test nhỏ hơn và dễ hiểu hơn.

## Test dữ liệu biên

Kiểm tra quyền truy cập, dữ liệu rỗng, giá trị giới hạn và hành vi transaction khi có lỗi giữa chừng.
