---
title: "Eloquent relationships: kiểm soát query graph và trạng thái model"
description: "Từ eager loading, pivot và morph tới dirty tracking, push và lifecycle của graph quan hệ."
date: "2026-12-01"
category: "Laravel"
tags: ["laravel", "eloquent", "relationships", "n-plus-one"]
published: true
---

# Eloquent relationships: kiểm soát query graph và trạng thái model

Bài viết này được biên tập từ toàn bộ ghi chú API trong catalog `01-eloquent-database`. Mục tiêu không phải liệt kê method, mà nối từng API với query shape, lifecycle, memory, transaction boundary và failure mode để có thể đưa vào code production một cách có kiểm soát.

> [!NOTE]
> Laravel 13.44.1 · Đối chiếu ngày 29-11-2026. Ví dụ trong bài chưa chạy trong ứng dụng của repo.

> [!IMPORTANT]
> Các sample chưa chạy trong ứng dụng của repo. Phải phân biệt relation method, dynamic property, hydrated Collection và bulk query trước khi suy luận query count, event hoặc authorization.

## Mục lục

- [Bảng tổng quan API](#bang-tong-quan-api)
- [Relation method và dynamic property](#relation-method-va-dynamic-property)
- [Truy vấn tồn tại quan hệ và eager load cùng điều kiện](#truy-van-ton-tai-quan-he-va-eager-load-cung-ieu-kien)
- [Eager loading có điều kiện và morph](#eager-loading-co-ieu-kien-va-morph)
- [`belongsToMany` và pivot lifecycle](#belongstomany-va-pivot-lifecycle)
- [`fresh()` và `refresh()`](#fresh-va-refresh)
- [Dirty tracking: attribute đã đổi hay đã lưu](#dirty-tracking-attribute-a-oi-hay-a-luu)
- [`replicate()` và clone bản ghi](#replicate-va-clone-ban-ghi)
- [Lưu graph quan hệ: `push()` và transaction boundary](#luu-graph-quan-he-push-va-transaction-boundary)
- [Ghi yên lặng và event semantics](#ghi-yen-lang-va-event-semantics)
- [Bảng chọn nhanh](#bang-chon-nhanh)
- [Ví dụ trọng tâm](#vi-du-trong-tam)
- [So sánh API gần nghĩa](#so-sanh-api-gan-nghia)
- [Lưu ý khi sử dụng](#luu-y-khi-su-dung)
- [Tham khảo](#tham-khao)

## Bảng tổng quan API

| API | Vai trò | Rủi ro cần kiểm soát |
| --- | --- | --- |
| without, withOnly | Điều chỉnh with mặc định cho một query | Không nhầm bỏ eager load với authorization hoặc xóa relation khỏi model |
| fresh, refresh | Nạp lại state từ database | fresh trả instance mới; refresh mutate instance hiện tại |
| replicate | Tạo model chưa lưu từ attributes hiện tại | Loại bỏ identity/unique fields trước khi save bản sao |
| push, save, toQuery | Persistence của model graph hoặc bulk từ collection | Relation chưa loaded không tự được lưu; bulk write có event semantics khác |
| whereBelongsTo, whereAttachedTo | Lọc Builder theo relation hoặc pivot | Custom key/relation inference cần kiểm tra; không tự authorize |
| chaperone, automatic eager loading | Giảm N+1 khi traversal graph | Query shape có thể ẩn khỏi call site; phải đo query count và memory |
| latestOfMany, oldestOfMany, ofMany | Chọn một child đại diện từ one-of-many relation | Aggregate/tie-breaker/index phải deterministic |
| saveQuietly, updateQuietly, deleteQuietly | Bỏ model events cho một thao tác | Chỉ dùng ở repair/import có audit; không dùng để che side effect |
| touchQuietly, withoutTouchingOn | Kiểm soát timestamp propagation | Cache/index phụ thuộc updated_at có thể không được invalidation |
| Model::withoutEvents | Tắt event trong callback | Scope tắt event phải ngắn và không bao quanh request flow lớn |
## Relation method và dynamic property

```php
$query = $user->posts(); // HasMany: relation/builder, chưa truy vấn kết quả
$posts = $user->posts;   // Collection: truy vấn nếu relation chưa loaded

$published = $user->posts()->where('status', 'published')->latest()->get();
// Output: relation method trả Builder; dynamic property trả Collection và có thể query ẩn khi relation chưa loaded.
```

Relation method giữ khả năng thêm điều kiện và aggregate. Dynamic property thuận tiện để đọc dữ liệu đã tải, nhưng có thể phát sinh query ẩn. Trong vòng lặp, property có thể gây N+1; dùng eager loading và kiểm tra bằng strictness/lazy-loading guard.

Khi chain `orWhere` lên relation, nhóm các nhánh OR vào closure. Nếu không, OR có thể thoát khỏi foreign-key constraint của relation và trả record thuộc parent khác:

```php
$user->posts()
    ->where(fn ($query) => $query
        ->where('active', true)
        ->orWhere('votes', '>=', 100))
    ->get();
// Output: foreign-key constraint của relation vẫn được giữ ngoài nhóm OR.
```

Predicate trên cột con vẫn cần tenant/authorization condition phù hợp; relation constraint chỉ giới hạn khóa liên kết, không tự áp mọi policy nghiệp vụ.

## Truy vấn tồn tại quan hệ và eager load cùng điều kiện

```php
$posts = Post::query()
    ->withWhereHas('comments', fn ($query) => $query->where('approved', true))
    ->withCount(['comments as approved_comments_count' => fn ($query) => $query->where('approved', true)])
    ->withExists(['comments as has_approved_comments' => fn ($query) => $query->where('approved', true)])
    ->get();
// Output: chỉ posts có comment approved được chọn; eager relation, count và exists dùng cùng predicate.
```

Ở ví dụ này count/exists đều cùng predicate `approved`; nếu dùng `withCount('comments')` trần thì count sẽ bao gồm cả comments chưa duyệt, dù eager-loaded relation bị giới hạn.

- `whereHas` lọc model cha theo predicate của relation; không tự tải relation.
- `with` tải relation; không lọc model cha.
- `withWhereHas` áp dụng cùng điều kiện cho cả lọc và eager load, giúp tránh khác biệt giữa “cha được chọn” và “con được trả về”.
- `withCount`, `withExists`, `withSum`, `withAvg`, `withMin`, `withMax` tạo attribute aggregate; chúng không materialize toàn bộ relation.
- Đặt alias cho aggregate nếu cần tên khác; nếu gọi `select`, đặt `withCount` sau `select` để không làm mất select list.

Khi cần điều kiện absence, `whereDoesntHave` biểu đạt anti-existence. Với morph relation, `whereHasMorph`/`whereDoesntHaveMorph` nhận một hoặc nhiều loại cụ thể; wildcard `*` có thể cần truy vấn bổ sung để khám phá các loại.

#### `whereBelongsTo`, `whereAttachedTo` và relation inference

```php
$posts = Post::query()->whereBelongsTo($author, 'author')->get();
$users = User::query()->whereAttachedTo($role, 'roles')->get();
// Output: chỉ trả model có relation tương ứng; relation chưa được eager load.
```

Các helper làm query theo relation rõ ràng hơn `whereIn(foreign_key, ...)`, nhất là khi relation dùng key/naming convention khác. Truyền tên relation tường minh nếu model có nhiều relation cùng loại hoặc tên không suy ra đúng; query vẫn không authorize resource.

**Bản chất.** `whereBelongsTo()` suy ra foreign key từ `belongsTo`; `whereAttachedTo()` lọc qua pivot của quan hệ many-to-many. Cả hai chỉ thêm predicate vào Builder, không tải relation và không kiểm tra policy.

**Khi dùng.** Dùng khi muốn giữ query theo domain relation thay vì hard-code foreign key/pivot; áp tenant và authorization ở cùng query boundary.

> [!NOTE]
> Với custom key hoặc nhiều relation cùng loại, truyền tên relation tường minh và test predicate để tránh suy luận nhầm.

### `chaperone()` tránh N+1 ngược

`with('comments')` tải children nhưng không mặc định hydrate parent vào từng child. Nếu trong vòng lặp gọi `$comment->post`, có thể phát sinh query ngược cho mỗi comment. `chaperone()` giữ parent instance trên children:

```php
public function comments(): HasMany
{
    return $this->hasMany(Comment::class)->chaperone();
}

$posts = Post::with('comments')->get();
// Output: comments đã loaded và mỗi comment có parent chaperone khi truy cập inverse relation.
```

Dùng cho traversal child→parent trong graph vừa eager-load; không thay cho giới hạn kích thước graph/chọn cột. Kiểm tra custom relation behavior và query count trong test.

**Bản chất.** `chaperone()` gắn parent đã có vào child trong quá trình eager loading, nhờ đó truy cập inverse relation không phát sinh query cho từng child. Nó không preload toàn bộ graph.

**Khi dùng.** Dùng khi vòng lặp đi child → parent sau khi đã load parent → children; vẫn giới hạn columns và kích thước graph.

> [!WARNING]
> `chaperone()` không chữa mọi N+1 ngoài inverse relation tương ứng; đo query count với serializer thật.

### Automatic eager loading: tiện lợi nhưng phải giữ query shape trong tầm kiểm soát

Laravel 13 có thể tự eager load relation được truy cập trên các model collection:

```php
$users = User::where('active', true)
    ->get()
    ->withRelationshipAutoloading();

foreach ($users as $user) {
    echo $user->posts->count();
}
// Output: relation posts được autoload theo collection khi consumer truy cập.
```

Hoặc bật `Model::automaticallyEagerLoadRelationships()` trong provider để áp dụng rộng hơn. Khi truy cập một relation trên một model trong collection, framework có thể tải relation cho cả nhóm model, giảm N+1 mà không khai báo `with()` tại query.

Đây là fallback hữu ích cho view/graph traversal nhưng query phát sinh trở nên ít hiển thị tại call site; collection lớn hoặc serializer chạm nhiều relations có thể tăng số row và memory đáng kể. Với endpoint có latency/payload contract rõ, ưu tiên `with()`/`withCount()`/Resource `whenLoaded()` để query graph tường minh. Dùng `withRelationshipAutoloading()` theo collection nếu chỉ cần opt-in cục bộ; theo dõi SQL/query count và không xem nó là thay thế cho kiểm tra N+1.

**Bản chất.** `withRelationshipAutoloading()` cho phép collection phối hợp eager load relation khi relation được truy cập; query shape lúc đó phụ thuộc vào code consumer.

**Khi dùng.** Dùng cho collection dùng chung giữa nhiều consumer khi khó khai báo trước relation; endpoint ổn định thường nên ưu tiên `with()` để query graph tường minh.

> [!NOTE]
> Automatic eager loading có thể làm tăng row và memory ngoài call site; bật strictness và đo query count với serializer thực tế.

## Eager loading có điều kiện và morph


#### `without()`

```php
$books = Book::query()->without('author')->get();
// Output: author không được eager load; các relation mặc định khác vẫn giữ nguyên.
```

**Bản chất.** `without()` bỏ relation cụ thể khỏi danh sách `$with` mặc định của Builder; nó không xóa relation đã loaded trên instance.

`withOnly()` không phải thêm một relation vào `$with`; nó thay danh sách eager load mặc định cho query đó.

**Khi dùng.** Dùng để bỏ một eager load mặc định gây tốn query ở một use case; không dùng để né policy hay lazy-loading guard.

> [!NOTE]
> `without()` chỉ thay query eager-load plan; nó không tắt lazy loading hoặc bỏ authorization.


#### `withOnly()`

```php
$books = Book::query()->withOnly('genre')->get();
// Output: chỉ genre được eager load; các relation trong $with bị loại bỏ.
```

**Bản chất.** `withOnly()` thay toàn bộ eager-load mặc định bằng danh sách được chỉ định; relation ngoài danh sách sẽ không được preload.

`withOnly()` không phải thêm một relation vào `$with`; nó thay danh sách eager load mặc định cho query đó.

**Khi dùng.** Dùng khi muốn whitelist relation cho query; kiểm tra serializer không truy cập relation ngoài danh sách.


Nếu model khai báo `$with` để luôn eager load, query cụ thể có thể bỏ một relation bằng `without()` hoặc thay toàn bộ danh sách mặc định bằng `withOnly()`. Đây là cách hữu ích cho export/list endpoint cần query shape rõ:


`withOnly()` không phải thêm một relation vào `$with`; nó thay danh sách eager load mặc định cho query đó. Dù bỏ nạp relation giúp giảm query và memory, code serialize/view phía sau không nên vô tình truy cập lại dynamic property rồi gây lazy load/N+1.


Khi giới hạn cột relation, vẫn phải chọn khóa cần cho việc ghép model (primary/foreign keys phù hợp). `load()` tải lại relation theo yêu cầu; `loadMissing()` chỉ tải khi chưa có trong trạng thái loaded. Với `morphTo`, `loadMorph` cho phép khai báo nested relations theo từng concrete type.

Đừng nhầm relation đã loaded với relation có đầy đủ dữ liệu: constrained eager load có thể chỉ chứa một phần các hàng. Tên relation vẫn được đánh dấu loaded; logic tiếp theo không nên suy ra đó là toàn bộ tập dữ liệu.

> [!NOTE]
> `withOnly()` thay toàn bộ `$with`; relation mà resource ngầm truy cập sẽ gây lazy load hoặc strictness violation.

## `belongsToMany` và pivot lifecycle


Trong Laravel 13, nếu chỉ muốn một thao tác pivot commit/rollback độc lập có thể dùng `$user->roles()->syncOrFail($roleIds)`. Nếu cùng transaction còn cập nhật membership/audit rows, dùng transaction ngoài cho toàn use case.

| `API` | Ý nghĩa | Cảnh báo |
| `---` | --- | --- |
| `attach` | Thêm pivot row | Có thể tạo duplicate nếu schema không có unique constraint |
| `detach` | Xóa pivot row theo related key (hoặc toàn bộ nếu bỏ tham số) | Đây là destructive write |
| `sync` | Đồng bộ tập liên kết; mặc định gỡ các ID không có trong input | Input thường phải là toàn bộ trạng thái mong muốn |
| `syncWithoutDetaching` | Thêm/cập nhật các liên kết gửi lên, không gỡ các liên kết khác | Không phải cơ chế idempotency thay cho unique index |
| `toggle` | Đổi trạng thái gắn/bỏ | Retry cùng payload có thể đảo ngược kết quả |
| `updateExistingPivot` | Cập nhật attributes của pivot row | Không thêm row nếu liên kết chưa tồn tại |
| `attachOrFail`, `detachOrFail`, `syncOrFail`, `syncWithoutDetachingOrFail`, `toggleOrFail` | Phiên bản transaction của thao tác pivot | API Laravel 13; kiểm tra exception và behavior đúng connection/driver |

Pivot metadata phải khai báo bằng `withPivot`; timestamps cần `withTimestamps`. Có thể đặt tên accessor khác `pivot` bằng `as`. Nếu pivot có hành vi nghiệp vụ đáng kể (state transitions, authorization, events), cân nhắc custom Pivot model hoặc model thực thể riêng thay vì xem pivot là bảng phụ vô danh.

`sync` thường trả cấu trúc ID được attached/detached/updated để caller quan sát thay đổi. Laravel 13 có các biến thể `OrFail` bao thao tác pivot trong transaction và rollback khi exception; nếu cần atomic cùng các ghi khác, bao toàn use case trong `DB::transaction`. Unique index trên cặp foreign keys vẫn là hàng rào chống cạnh tranh.

#### One-of-many relation theo bản ghi đại diện

```php
public function latestPrice(): HasOne
{
    return $this->hasOne(Price::class)->latestOfMany('published_at');
}

$price = Product::query()->with('latestPrice')->findOrFail($productId);
// Output: mỗi product nhận một Price đại diện theo aggregate/order đã chọn.
```

**Bản chất.** `latestOfMany()`/`oldestOfMany()` chọn một child đại diện trong relation; `ofMany()` cho phép chỉ định aggregate và tie-breaker. Đây là relation query, không phải `latest()` trên toàn bộ collection sau khi hydrate.

**Khi dùng.** Dùng cho current price/latest status hoặc one-of-many snapshot; tạo index theo foreign key + cột aggregate và định nghĩa tie-breaker khi timestamp trùng.

> [!NOTE]
> Nếu nhiều child có cùng giá trị aggregate, thiếu tie-breaker có thể làm bản ghi đại diện không deterministic; kiểm tra SQL/index trên driver mục tiêu.


One-of-many biểu diễn child được chọn theo aggregate/tie-breaker và predicate (ví dụ giá mới nhất đã hiệu lực). Thêm tie-breaker unique để kết quả xác định khi timestamp trùng. Tạo index theo query plan. Có giới hạn engine/type; PostgreSQL không hỗ trợ `MAX` trên UUID cho one-of-many, nên chọn khóa sortable khác hoặc query design khác.

## `fresh()` và `refresh()`


#### `fresh()`

```php
$fresh = $order->fresh(['items']);
// Output: instance mới từ database hoặc null nếu row đã bị xóa; object cũ không đổi.
```

**Bản chất.** `fresh()` query lại database và trả một instance mới; object cũ, dirty state và reference của caller vẫn giữ nguyên.

**Khi dùng.** Dùng khi cần snapshot instance mới mà vẫn giữ object cũ để so sánh dirty state hoặc audit.

> [!NOTE]
> Nếu các caller đang giữ cùng instance, dùng `refresh()` hoặc truyền object mới rõ ràng; `fresh()` không cập nhật reference cũ.


#### `refresh()`

```php
$order->refresh();
// Output: chính instance được hydrate lại; dirty attributes và relation đã load được thay thế.
```

**Bản chất.** `refresh()` query lại rồi mutate chính instance; dirty attribute chưa save có thể bị ghi đè và relation đã loaded được nạp lại.

**Khi dùng.** Dùng khi caller đang giữ reference tới chính model và cần thay state tại chỗ; mọi thay đổi chưa save sẽ bị mất.



`fresh()` không mutate instance ban đầu và eager load relation theo danh sách truyền vào. `refresh()` thay attribute của chính instance từ database và làm mới các relation đã load. `refreshForUpdate()` nạp lại với update lock (gọi trong transaction phù hợp). Chúng không tự khắc phục stale object giữa refresh và lần ghi kế tiếp; concurrency cần optimistic versioning, khóa hoặc constraint tùy invariant.

> [!NOTE]
> Sau `fresh()`, thay reference trong collection/service nếu caller cần state mới; object cũ vẫn giữ dữ liệu cũ.

## Dirty tracking: attribute đã đổi hay đã lưu


- `isDirty` / `isClean`: so sánh memory state hiện tại với original state của model.
- `getDirty`: map attribute đang khác original.
- `wasChanged` / `getChanges`: kết quả thay đổi của lần save gần nhất; không phải audit log lâu dài.
- `getOriginal`: giá trị original theo snapshot model hiện tại; sau save snapshot có thể đã đồng bộ.
- `getPrevious`: giá trị trước lần save gần nhất; tiện tạo diff/audit payload ngay trong lifecycle, nhưng không thay audit table lâu dài.
- `discardChanges()`: bỏ các thay đổi chưa lưu và phục hồi attributes theo original snapshot. Không dùng để khôi phục sau khi DB commit hay như rollback database.

Dirty tracking không phải optimistic locking. Hai request cùng sửa một hàng vẫn có thể ghi đè nhau nếu không có version column/conditional update/lock.

## `replicate()` và clone bản ghi


#### `replicate()`

```php
$copy = $product->replicate(['sku', 'created_at']);
$copy->name .= ' (copy)';
$copy->save();
// Output: row mới không chứa primary key/fields bị except.
```

**Bản chất.** `replicate()` tạo model mới chưa lưu, sao chép attributes được phép và bỏ các khóa/timestamps mặc định theo semantics của framework; có thể truyền danh sách cần loại trừ. Đây không phải deep clone graph: relations không tự nhân bản.

**Khi dùng.** Dùng để clone draft/template; loại identity, unique key và foreign key không nên sao chép mù trước khi save.



`replicate()` tạo model mới chưa lưu, sao chép attributes được phép và bỏ các khóa/timestamps mặc định theo semantics của framework; có thể truyền danh sách cần loại trừ. Đây không phải deep clone graph: relations không tự nhân bản. Kiểm tra unique fields, tenant ownership, casts/derived state và authorization trước khi lưu bản sao.

> [!NOTE]
> Clone có thể mang theo business key/foreign key; danh sách except phải được review cùng unique constraint.

## Lưu graph quan hệ: `push()` và transaction boundary


#### `push()`

```php
$post->comments->each(fn (Comment $comment) => $comment->markAsReviewed());
$post->push();
// Output: model và relation đã load được lưu đệ quy; relation chưa load không tự xuất hiện.
```

**Bản chất.** `push()` save model gốc và các relation đã được load trong graph; nó không tự phát hiện mọi relation chưa load và không phải bulk writer.

`push()` tiện khi đã có graph nhỏ trong memory, nhưng không thay cho `createMany`, bulk update hay thiết kế aggregate rõ ràng. Nó không tự biến việc lưu graph thành một transaction cho toàn use case; bọc `DB::transaction()` nếu yêu cầu all-or-nothing.

**Khi dùng.** Dùng cho graph nhỏ đã load đầy đủ và bọc transaction; không dùng như bulk persistence cho collection lớn.

> [!NOTE]
> `push()` chỉ đi qua graph relation đã load; không dùng để chứng minh toàn bộ aggregate đã được persist atomic.


#### `save()`

```php
$post->title = 'Bản cập nhật';
$saved = $post->save();
// Output: bool; chỉ instance này được lưu, không tự save graph relation.
```

**Bản chất.** `save()` chỉ persist instance hiện tại; relation child thay đổi phải được save riêng hoặc dùng graph path có transaction.

`push()` tiện khi đã có graph nhỏ trong memory, nhưng không thay cho `createMany`, bulk update hay thiết kế aggregate rõ ràng. Nó không tự biến việc lưu graph thành một transaction cho toàn use case; bọc `DB::transaction()` nếu yêu cầu all-or-nothing.

**Khi dùng.** Dùng khi chỉ model cha cần persist; nếu relation cũng thay đổi, save() không thay thế push() hoặc explicit child save.


`save()` lưu một model; `push()` đi qua các relation đã nạp trên model graph và lưu chúng đệ quy:


`push()` tiện khi đã có graph nhỏ trong memory, nhưng không thay cho `createMany`, bulk update hay thiết kế aggregate rõ ràng. Nó không tự biến việc lưu graph thành một transaction cho toàn use case; bọc `DB::transaction()` nếu yêu cầu all-or-nothing. Chỉ những relation đang nằm trên graph mới được lưu; eager-loading nhầm graph lớn cũng làm tăng query và memory.

`pushQuietly()` lưu graph trong khi tắt model events theo semantics của API; chỉ dùng khi caller chủ động thay thế observer side effects. Không nhầm “quiet” với “atomic”.

> [!NOTE]
> `save()` không tự transaction nhiều model; event observer có thể tạo side effect ngoài database.

## Ghi yên lặng và event semantics


#### `Model::withoutEvents(...)`

```php
$user = Model::withoutEvents(fn () => User::create($attributes));
// Output: callback chạy và model được lưu; model events trong scope không được phát.
```

**Bản chất.** `withoutEvents()` tắt dispatcher model event trong callback, không rollback, không khóa transaction và không bypass mass-assignment.

**Khi dùng.** Dùng cho repair/import đã có audit hoặc index sync riêng; không dùng trong request thông thường để né observer.

> [!NOTE]
> `withoutEvents()` tắt cả observer side effect trong callback; nếu audit, search hoặc cache phụ thuộc event, phải chạy cơ chế bù hoặc ghi rõ đây là repair path.

#### `touchQuietly()`

```php
$comment->touchQuietly();
// Output: timestamps của model được cập nhật mà không phát model events.
```

**Bản chất.** `touchQuietly()` chỉ quiet việc cập nhật timestamp; nó không quiet các thao tác khác và không làm write atomic.

**Khi dùng.** Dùng khi cần cập nhật freshness metadata nhưng không muốn lifecycle listener chạy; kiểm tra cache/index phụ thuộc `updated_at`.

> [!NOTE]
> `touchQuietly()` chỉ đổi timestamp; dùng nó để che domain mutation sẽ bỏ qua observer audit/cache/index mà hệ thống có thể đang phụ thuộc.

#### `Model::withoutTouchingOn([User::class], $callback)`

```php
Model::withoutTouchingOn([User::class], function () use ($comment): void {
    $comment->save();
});
// Output: quan hệ touch tới User bị tắt trong callback; child vẫn được save.
```

**Bản chất.** API giới hạn việc tự động cập nhật timestamp của parent model trong một scope cụ thể; nó không tắt toàn bộ model event.

**Khi dùng.** Dùng cho import/batch khi parent timestamp churn không mang ý nghĩa; phải có chiến lược cache invalidation riêng nếu cần.

> [!NOTE]
> Scope chỉ có hiệu lực trong callback; không giả định nó ảnh hưởng request/worker khác.

## Bảng chọn nhanh


#### `toQuery()`

```php
$orders = Order::query()->whereIn('id', $orderIds)->get();
$affected = $orders->toQuery()->update(['reviewed_at' => now()]);
// Output: số row update theo điều kiện của collection; bulk update không phát event từng model.
```

**Bản chất.** `toQuery()` dựng Builder từ key của Eloquent Collection hiện tại; thao tác sau đó là bulk query và không đồng bộ state object đang giữ.

`toQuery()` tạo builder bị giới hạn bởi primary keys của collection. `update()` vẫn là bulk SQL: model instances đang nằm trong collection không tự được refresh; casts/mutators và per-model events không chạy như gọi `save()` từng model.

**Khi dùng.** Dùng để bulk update chính tập model đã chọn; nhớ rằng query mới không đồng bộ state của các instance đang nằm trong memory.


| `Nhu cầu` | API | Giới hạn chính |
| `---` | --- | --- |
| `Lọc cha theo con và trả đúng các con đó` | `withWhereHas` | Cùng predicate; không thay authorization |
| `Chỉ biết có con hay không` | `withExists` / `whereHas` | Boolean/exists, không trả relation rows |
| `Tổng hợp dữ liệu con` | `withCount` / `withSum`... | Aggregate theo SQL; alias/select ordering cần chú ý |
| `Thêm quan hệ pivot không gỡ quan hệ khác` | `syncWithoutDetaching` | Schema vẫn cần unique key |
| `Đặt toàn bộ tập liên kết về trạng thái mới` | `sync` | Có thể detach các liên kết bị thiếu |
| `Làm mới instance hoặc tạo snapshot mới` | `refresh` / `fresh` | Không tự ngăn stale write |
| `Kiểm tra attribute vừa đổi` | `isDirty` / `wasChanged` | Không phải history hay concurrency control |
| `Clone attributes model` | `replicate` | Không deep-copy relations |

> [!NOTE]
> Bulk update từ `toQuery()` không đồng bộ các instance đã hydrate và không chạy event như instance save.

### Chi tiết semantics của Eloquent Collection bulk update

Khi đã có một tập model và muốn áp dụng cùng một bulk write cho chính các ID đó, Eloquent Collection cung cấp `toQuery()`:


`toQuery()` tạo builder bị giới hạn bởi primary keys của collection. `update()` vẫn là bulk SQL: model instances đang nằm trong collection không tự được refresh; casts/mutators và per-model events không chạy như gọi `save()` từng model. Với update đồng thời, vẫn cần predicate/invariant phù hợp.

## Ví dụ trọng tâm

API này minh họa model query, hydration, persistence and database invariants.


## So sánh API gần nghĩa

| `API` | Khi dùng | Khác biệt cần nhớ |
| `---` | --- | --- |
| `eloquent relationships and state` | xử lý tập dữ liệu đã hydrate | không thay Builder/query planning |
| `Eloquent Builder` | hydrate model và lifecycle | phù hợp domain model |
| `Query Builder` | SQL/result thô và bulk | không có đầy đủ model events |

## Lưu ý khi sử dụng

> [!WARNING]
> with/withOnly kiểm soát eager loading; load dùng sau khi model đã có; chaperone giải quyết parent hydration trong một số quan hệ inverse.

## Tham khảo

- [Laravel 13 Eloquent relationships](https://laravel.com/docs/13.x/eloquent-relationships)
- [Laravel 13 Eloquent](https://laravel.com/docs/13.x/eloquent)
- [API `BelongsToMany`](https://api.laravel.com/docs/13.x/Illuminate/Database/Eloquent/Relations/BelongsToMany.html)
- [API Eloquent Model: dirty state và save helpers](https://api.laravel.com/docs/13.x/Illuminate/Database/Eloquent/Model.html)

- [Tài liệu Laravel 13 — database](https://laravel.com/docs/13.x/database)
- [Quy ước nguồn và version của repo](../../docs/REFERENCES.md)

