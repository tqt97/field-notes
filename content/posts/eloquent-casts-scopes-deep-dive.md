---
title: "Eloquent casts, scopes và hooks: đừng giấu nghiệp vụ trong lớp trình bày"
description: "Phân biệt representation, query predicate và post-processing để model dễ đoán, dễ test và không tạo query ngầm."
date: "2026-12-01"
category: "Laravel"
tags: ["laravel", "eloquent", "casts", "scopes"]
published: true
---

# Eloquent casts, scopes và hooks: đừng giấu nghiệp vụ trong lớp trình bày

Bài viết này được biên tập từ toàn bộ ghi chú API trong catalog `01-eloquent-database`. Mục tiêu không phải liệt kê method, mà nối từng API với query shape, lifecycle, memory, transaction boundary và failure mode để có thể đưa vào code production một cách có kiểm soát.

> [!NOTE]
> Laravel 13.44.1 · Đối chiếu ngày 29-11-2026. Ví dụ trong bài chưa chạy trong ứng dụng của repo.

> [!IMPORTANT]
> Mỗi card phân biệt rõ model cast, query cast, Eloquent scope và query hook. Các ví dụ cần được kiểm tra lại với PHP, composer.lock, database driver và schema thật trước khi áp dụng.

## Mục lục

- [Bảng tổng quan API](#bang-tong-quan-api)
- [Attribute casts](#attribute-casts)
- [Accessor và mutator](#accessor-va-mutator)
- [Query-time casts](#query-time-casts)
- [Local scope](#local-scope)
- [Global scope](#global-scope)
- [Soft delete](#soft-delete)
- [withAttributes](#withattributes)
- [Mass assignment và strictness](#mass-assignment-va-strictness)
- [afterQuery](#afterquery)
- [Tham khảo](#tham-khao)

## Bảng tổng quan API

| API | Vai trò | Không nên dùng khi |
| --- | --- | --- |
| `array`, `AsArrayObject` | Chuyển JSON attribute thành cấu trúc PHP | Cần schema/domain validation nhiều field |
| `AsCollection`, `AsEnumCollection` | Hydrate JSON thành Collection hoặc enum collection | Dữ liệu legacy chưa đảm bảo backed value |
| `AsVector` | Map vector column với PHP representation | Database/index chưa hỗ trợ vector hoặc dimension chưa ổn định |
| `hashed` | Hash một chiều khi ghi attribute | Cần decrypt hoặc gửi lại plaintext |
| `Attribute::make` | Get/set representation của model attribute | Cần query, authorization hoặc I/O |
| `withCasts` | Cast tạm cho expression/legacy column | Field luôn cần cùng cast lâu dài |
| `#[Scope]` | Compose predicate trên Eloquent Builder | Muốn thay policy/authorization |
| `withoutGlobalScope(s)` | Bypass default query constraint trong flow được authorize | Endpoint tenant thông thường |
| SoftDeletes APIs | Mở row deleted, restore hoặc force delete | Chưa có retention, policy và audit |
| `withAttributes` | Vừa lọc relation vừa đặt default khi create | Chỉ muốn lọc query, không muốn đổi payload tạo |
| `fill`, `forceFill`, `shouldBeStrict` | Kiểm soát mass assignment và lỗi programming | Tin tưởng payload client hoặc bật strictness không có rollout |
| `afterQuery` | Post-process result sau query | Cần filter, pagination hoặc invariant chạy trong SQL |

## Attribute casts

#### `array` và `AsArrayObject`

```php
protected function casts(): array
{
    return [
        'metadata' => 'array',
        'options' => AsArrayObject::class,
    ];
}

$order->metadata = ['source' => 'import'];
$order->options['priority'] = 'high';
$order->save();
// Output: metadata đọc về array; options đọc về AsArrayObject và dirty state được theo dõi.
```

**Bản chất.** Cast `array` giải mã JSON thành array PHP. `AsArrayObject` giữ object mutable để thay đổi phần tử có thể được Eloquent nhận diện khi lưu.

**Khi dùng.** Chọn `array` cho payload đọc/ghi đơn giản; chọn `AsArrayObject` khi code cần mutate nested key mà không muốn gán lại toàn bộ attribute.

> [!WARNING]
> JSON `null` và SQL `NULL` không luôn có cùng semantics. Chốt representation trước khi dùng `whereNull`, unique index hoặc partial index.

#### `AsCollection` và `AsEnumCollection`

```php
protected function casts(): array
{
    return [
        'tags' => AsCollection::class,
        'states' => AsEnumCollection::of(OrderState::class),
    ];
}

$order->tags = collect(['vip', 'priority']);
$order->save();
// Output: tags là Collection; states hydrate thành Collection<OrderState>.
```

**Bản chất.** `AsCollection` chuyển JSON thành Collection. `AsEnumCollection` còn map từng phần tử qua backed enum, nên dữ liệu DB sai value có thể throw ngay khi hydrate.

**Khi dùng.** Dùng enum collection khi domain cần type-safe state; dùng `array` nếu đây chỉ là payload transport và không cần coupling với enum.

> [!NOTE]
> Kiểm kê backed value của dữ liệu cũ trước khi đổi sang `AsEnumCollection`; một row sai có thể làm cả query hydrate thất bại.

#### `AsVector`

```php
use Illuminate\Database\Eloquent\Casts\AsVector;

protected function casts(): array
{
    return ['embedding' => AsVector::class];
}

$document->embedding = [0.12, -0.04, 0.88];
$document->save();
// Output: vector được ghi/đọc theo vector representation; dimension phải khớp column/index.
```

**Bản chất.** `AsVector` chỉ chuyển representation giữa PHP và vector column. Nó không tạo embedding, normalize vector hay quyết định metric similarity.

**Khi dùng.** Dùng khi database và index đã hỗ trợ vector, dimension là invariant của domain và query layer đã thống nhất metric.

> [!IMPORTANT]
> Kiểm tra đồng thời dimension của embedding provider, column, index và query. Array hợp lệ về PHP vẫn có thể bị database từ chối hoặc cho similarity sai.

#### `hashed`

```php
protected function casts(): array
{
    return ['invite_code' => 'hashed'];
}

$user->invite_code = 'one-time-code';
$user->save();
// Output: database lưu hash; đọc lại không thể khôi phục invite_code plaintext.
```

**Bản chất.** `hashed` là chuyển đổi một chiều khi ghi. Nó phù hợp với giá trị chỉ cần verify, không phù hợp với secret cần gửi lại hoặc decrypt.

**Khi dùng.** Dùng cho one-way secret; dùng `Hash` cho password và `Crypt`/encrypted cast cho dữ liệu cần khôi phục.

> [!WARNING]
> Không dùng `hashed` cho token OAuth, API key hoặc dữ liệu cần gửi lại provider.

## Accessor và mutator

#### `Attribute::make`

```php
use Illuminate\Database\Eloquent\Casts\Attribute;

protected function displayName(): Attribute
{
    return Attribute::make(
        get: fn (?string $value) => trim((string) $value),
        set: fn (string $value) => ['display_name' => trim($value)],
    );
}

$user->display_name = '  Linh  ';
$user->save();
// Output: giá trị lưu đã trim; đọc attribute trả về representation đã chuẩn hóa.
```

**Bản chất.** `Attribute::make` định nghĩa get/set ở model boundary. Accessor có thể chạy khi serialize, còn mutator có thể chạy trong mass assignment.

**Khi dùng.** Dùng cho representation hoặc normalization cục bộ; đưa validation nhiều field, authorization, query và external I/O ra use case/service.

> [!NOTE]
> Accessor chạy hàng nghìn lần trong list/serializer có thể tạo chi phí lớn; không gọi service hoặc query ẩn trong accessor.

## Query-time casts

#### `withCasts`

```php
$events = Event::query()
    ->select(['id', 'payload_json'])
    ->withCasts(['payload_json' => 'array'])
    ->get();
// Output: payload_json chỉ được cast cho result của query này; model cast cố định không đổi.
```

**Bản chất.** `withCasts` thay cách hydrate expression, alias hoặc legacy column trong query hiện tại. Nó không đổi schema và không tự áp dụng cho write path.

**Khi dùng.** Dùng cho computed select hoặc migration chuyển tiếp; nếu field luôn cần cast, chuẩn hóa ở model hoặc scope có tên.

> [!NOTE]
> Gọi `withCasts` ở mọi query là dấu hiệu model đang thiếu một representation contract ổn định.

## Local scope

#### `#[Scope]`

```php
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;

#[Scope]
protected function visibleTo(Builder $query, User $actor): void
{
    $query->where('tenant_id', $actor->tenant_id)
        ->where('status', 'published');
}

$posts = Post::query()->visibleTo($actor)->latest()->get();
// Output: Builder được compose tenant/status predicate; query chỉ chạy ở get().
```

**Bản chất.** `#[Scope]` đăng ký method compose predicate trên Eloquent Builder. Scope không execute query và không phải authorization.

**Khi dùng.** Dùng cho điều kiện tái sử dụng có input rõ như tenant/status; policy vẫn phải kiểm tra actor ở boundary.

> [!WARNING]
> Scope không tự bảo vệ mọi path. Binding, export và raw query phải áp cùng tenant invariant nếu đó là yêu cầu bảo mật.

#### `orWhere` trong scope

```php
$posts = Post::query()
    ->visibleTo($actor)
    ->where(fn ($query) =>
        $query->where('featured', true)
            ->orWhere('author_id', $actor->id)
    )
    ->get();
// Output: OR được group; predicate tenant/status của scope vẫn áp dụng bên ngoài group.
```

**Bản chất.** `orWhere` không tự biết ranh giới của global/local scope. Nếu không group, nhánh OR có thể nới lỏng điều kiện tenant hoặc trạng thái.

**Khi dùng.** Luôn group OR trong closure và viết test cross-tenant cho cả nhánh true/false.

> [!IMPORTANT]
> Kiểm tra SQL grouping bằng test có nhiều tenant; lỗi này thường trả dữ liệu sai mà happy-path một tenant không phát hiện.

## Global scope

#### `withoutGlobalScope` và `withoutGlobalScopes`

```php
$allTenants = Post::withoutGlobalScope(TenantScope::class)
    ->whereKey($postId)
    ->firstOrFail();
// Output: query bypass TenantScope; caller chịu trách nhiệm authorization và tenant boundary.
```

**Bản chất.** API loại bỏ một hoặc nhiều global scope khỏi Builder hiện tại. Nó không xóa scope khỏi model và không khôi phục authorization.

**Khi dùng.** Chỉ dùng trong maintenance/admin flow đã authorize, kèm điều kiện bổ sung và audit reason rõ ràng.

> [!WARNING]
> Đây là escape hatch bảo mật. Không expose `withoutGlobalScope(s)` trực tiếp qua request parameter.

## Soft delete

#### `withTrashed`, `onlyTrashed`, `restore` và `forceDelete`

```php
$deleted = Post::onlyTrashed()->whereKey($postId)->firstOrFail();
$deleted->restore();
// Output: row trở lại trạng thái active và chạy restore lifecycle.

$deleted->forceDelete();
// Output: row bị xóa vật lý; restore không thể khôi phục nữa.
```

**Bản chất.** `withTrashed` mở rộng tập row, `onlyTrashed` chỉ lấy row đã xóa mềm, `restore` là reversible state transition, còn `forceDelete` là destructive operation.

**Khi dùng.** Dùng `restore` cho workflow khôi phục có policy; chỉ cho phép `forceDelete` khi retention, audit và orphan handling đã rõ.

> [!WARNING]
> `forceDelete` không rollback object storage/search index/side effect ngoài DB; cần cleanup hoặc outbox tương ứng.

#### `restoreOrCreate` và `createOrRestore`

```php
$member = Member::query()->restoreOrCreate(
    ['account_id' => $accountId, 'email' => $email],
    ['name' => $name],
);
// Output: row active được tìm hoặc row soft-deleted được restore.

$member = Member::query()->createOrRestore(
    ['account_id' => $accountId, 'email' => $email],
    ['name' => $name],
);
// Output: thử insert trước; unique conflict mới tìm và restore row cũ.
```

**Bản chất.** `restoreOrCreate` thiên về read-before-create; `createOrRestore` thiên về create-first. Cả hai đều phụ thuộc unique key và soft-delete scope.

**Khi dùng.** Chọn theo read-first/create-first semantics; không coi values là update đầy đủ cho row đã tồn tại.

> [!NOTE]
> Unique index phải bao phủ business key thực tế; nếu soft-deleted row vẫn tham gia uniqueness, kiểm tra partial/index strategy của database.

## `withAttributes`

#### `withAttributes`

```php
public function drafts(): HasMany
{
    return $this->hasMany(Post::class)
        ->withAttributes(['status' => 'draft']);
}

$draft = $user->drafts()->create(['title' => 'Bản nháp']);
// Output: relation lọc status=draft và model mới nhận status=draft khi tạo.
```

**Bản chất.** `withAttributes` vừa thêm điều kiện query relation vừa dùng attributes đó làm default khi tạo qua relation; nó khác `where` chỉ lọc.

**Khi dùng.** Dùng cho relation có invariant mặc định như draft; không dùng khi filter không nên ảnh hưởng payload tạo.

> [!NOTE]
> `withAttributes` không phải authorization. Tenant/status nhạy cảm vẫn phải được đặt ở server-side use case.

## Mass assignment và strictness

#### `fill`, `forceFill` và `shouldBeStrict`

```php
Model::shouldBeStrict(! app()->isProduction());

$post->fill($request->safe()->only(['title', 'body']));
$post->save();
// Output: chỉ allowlist đã validate được gán; strict mode có thể lộ discarded/missing/lazy attribute.

$post->forceFill(['system_flag' => true]);
// Output: guard bị bypass; chỉ dùng với giá trị do server kiểm soát.
```

**Bản chất.** `fill` tôn trọng `$fillable`/`$guarded`, `forceFill` bypass mass-assignment guard, còn `shouldBeStrict` làm lỗi programming lộ ra theo môi trường.

**Khi dùng.** Validate/allowlist trước `fill`; chỉ `forceFill` ở code trusted và rollout strictness từng bước.

> [!WARNING]
> `forceFill` không phải cách “sửa” validation. Dùng nó với input client có thể biến mass-assignment bug thành privilege escalation.

## `afterQuery`

#### `afterQuery`

```php
$posts = Post::query()
    ->afterQuery(fn ($posts) =>
        $posts->filter(fn (Post $post) => $post->is_public)
    )
    ->get();
// Output: filter chạy sau database; row private vẫn đã được đọc/hydrate.
```

**Bản chất.** `afterQuery` chạy sau query/hydration trên result path. Nó không thay `where`, count, pagination hoặc invariant cần thực thi trong SQL.

**Khi dùng.** Dùng cho post-processing kỹ thuật dùng lại; không authorize, mutate domain state hoặc query thêm theo từng model trong callback.

> [!WARNING]
> Nếu filter có thể biểu đạt bằng SQL, đặt nó trước terminal query. `afterQuery` có thể làm pagination/count và memory cost sai với kỳ vọng.

## Tham khảo

- [Eloquent mutators và casts](https://laravel.com/docs/13.x/eloquent-mutators)
- [Eloquent relationships và withAttributes](https://laravel.com/docs/13.x/eloquent-relationships)
- [Eloquent scopes](https://laravel.com/docs/13.x/eloquent#query-scopes)
- [Eloquent Model API](https://api.laravel.com/docs/13.x/Illuminate/Database/Eloquent/Model.html)
- [Quy ước nguồn và version của repo](../../docs/REFERENCES.md)

