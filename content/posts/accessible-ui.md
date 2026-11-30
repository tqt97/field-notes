---
title: "Một vài nguyên tắc UI dễ đọc và dễ dùng"
description: "Tương phản, kích thước chữ, focus state và thiết kế responsive cho nội dung dài."
date: "2026-11-24"
category: "Thiết kế"
tags: ["accessibility", "design", "ux"]
cover: "/images/design.svg"
published: true
---

## Tương phản giúp nội dung rõ ràng

Màu chữ phụ vẫn cần đủ tương phản với nền. Đừng chỉ dùng màu để biểu đạt trạng thái; kết hợp nhãn, biểu tượng hoặc hình dạng.

### Nội dung dài cần nhịp đọc

Giới hạn độ rộng dòng, tăng line height vừa phải, tạo khoảng cách giữa các heading và đoạn văn.

```css
.reading-content {
  max-width: 72ch;
  line-height: 1.8;
}
```

## Kiểm tra bàn phím và màn hình nhỏ

Đảm bảo mọi điều khiển có thể dùng bằng bàn phím, focus dễ nhận ra và layout không tràn ngang ở viewport nhỏ.

## Các API Laravel 13 ít được chú ý

> [!NOTE]
> Laravel 13.44.1 · Đối chiếu ngày 29-11-2026. Ví dụ trong bài chưa chạy trong ứng dụng của repo.

> [!IMPORTANT]
> Kiểm tra PHP, composer.lock, driver và package version trước khi áp dụng.

## Mục lục

- [Tương phản giúp nội dung rõ ràng](#tương-phản-giúp-nội-dung-rõ-ràng)
  - [Nội dung dài cần nhịp đọc](#nội-dung-dài-cần-nhịp-đọc)
- [Kiểm tra bàn phím và màn hình nhỏ](#kiểm-tra-bàn-phím-và-màn-hình-nhỏ)
- [Các API Laravel 13 ít được chú ý](#các-api-laravel-13-ít-được-chú-ý)
- [Mục lục](#mục-lục)
- [Bảng tổng quan API](#bảng-tổng-quan-api)
- [Resolve Eloquent model ngay từ Form Request](#resolve-eloquent-model-ngay-từ-form-request)
    - [`model()`](#model)
    - [`modelOrFail()`](#modelorfail)
    - [`models()`](#models)
- [HTTP QUERY route](#http-query-route)
  - [`Route::query()`](#routequery)
- [Markdown content negotiation](#markdown-content-negotiation)
  - [`wantsMarkdown()` và `acceptsMarkdown()`](#wantsmarkdown-và-acceptsmarkdown)
  - [`response()->markdown()`](#response-markdown)
- [JSON API Resources và model discovery](#json-api-resources-và-model-discovery)
  - [`make:resource --json-api` và `JsonApiResource`](#makeresource---json-api-và-jsonapiresource)
  - [`toResource()` và `toResourceCollection()`](#toresource-và-toresourcecollection)
  - [`JsonApiResource::maxRelationshipDepth()`](#jsonapiresourcemaxrelationshipdepth)
- [Gia hạn TTL mà không đọc rồi ghi lại bằng Cache touch](#gia-hạn-ttl-mà-không-đọc-rồi-ghi-lại-bằng-cache-touch)
    - [`Cache::touch`](#cachetouch)
- [Schedule nhiều node: default single-server](#schedule-nhiều-node-default-single-server)
  - [`Schedule::alwaysOnOneServer()` và `withoutOverlapping()`](#schedulealwaysononeserver-và-withoutoverlapping)
- [OLAP workload trên Vitess và PlanetScale](#olap-workload-trên-vitess-và-planetscale)
  - [`isVitess()` và `olap()`](#isvitess-và-olap)
- [Checklist khi đưa API mới vào production](#checklist-khi-đưa-api-mới-vào-production)
- [Ví dụ trọng tâm](#ví-dụ-trọng-tâm)
- [So sánh API gần nghĩa](#so-sánh-api-gần-nghĩa)
- [Lưu ý khi sử dụng](#lưu-ý-khi-sử-dụng)
- [Tham khảo](#tham-khảo)

## Bảng tổng quan API

| API/nhóm API | Vai trò | Điểm cần phân biệt |
| --- | --- | --- |
| `model()` | Resolve một identifier thành model hoặc `null` | Phù hợp khi resource là tùy chọn; không tự biến kết quả thiếu thành lỗi HTTP. |
| `modelOrFail()` | Resolve một identifier và fail ngay khi không tìm thấy | Hợp với resource bắt buộc; exception cần được map đúng thành 404. |
| `models()` | Resolve danh sách identifier thành collection model | Phải quyết định rõ thứ tự, identifier thiếu và giới hạn kích thước input. |
| `Route::query()` | Đăng ký route nhận HTTP `QUERY` | Interoperability của client, proxy và cache quan trọng hơn việc payload được gửi trong body. |
| `wantsMarkdown()` / `acceptsMarkdown()` | Content negotiation cho `text/markdown` | `wants` xét định dạng được ưu tiên; `accepts` chỉ xét có chấp nhận hay không. |
| `response()->markdown()` | Tạo response Markdown với status/header | Không sanitize Markdown và không thay thế authorization. |
| `JsonApiResource` | Serialize resource theo JSON:API | Allowlist relationship, fieldset và include depth là boundary của API công khai. |
| `toResource()` / `toResourceCollection()` | Tự phát hiện resource theo model/convention | Convention sai có thể làm response sai schema; truyền class tường minh khi cần. |
| `Cache::touch` | Gia hạn TTL mà không đọc rồi ghi lại value | Không tạo entry mới; semantics còn phụ thuộc cache store. |
| `Schedule::alwaysOnOneServer()` | Đặt mặc định single-server cho các task schedule sau đó | Cần shared lock store; không thay thế idempotency hoặc retry. |
| `olap()` / `isVitess()` | Chọn workload OLAP và nhận diện Vitess | Không phải read-replica switch và không tự làm query phân tích rẻ hơn. |

## Resolve Eloquent model ngay từ Form Request

#### `model()`

```php
$project = $request->model(
    'project_id',
    Project::class,
    fn (Builder $query) => $query->where('tenant_id', $request->user()->tenant_id),
);
// Input project_id không tồn tại hoặc bị tenant scope loại bỏ: $project === null.
return $project
    ? response()->json(['id' => $project->getKey()])
    : response()->json(['data' => null]);
```

**Bản chất.** `model()` đọc một input identifier và thực hiện lookup model trong query đã được scope. Kết quả là một instance của `Project` hoặc `null`; nó không ném `ModelNotFoundException` chỉ vì input không resolve được. Closure được nhóm vào query trước điều kiện tìm theo key, vì vậy tenant boundary được áp dụng trong cùng một lần lookup.

**Khi dùng.** Dùng cho filter tùy chọn, quan hệ có thể vắng mặt hoặc endpoint muốn tự quyết định response khi resource không tồn tại. Nếu resource là bắt buộc, `modelOrFail()` làm contract rõ hơn.

> [!WARNING]
> `null` không nói rõ nguyên nhân là thiếu input, identifier sai hay record nằm ngoài tenant. Nếu ba trường hợp cần response khác nhau, hãy validate input trước và log/authorize ở boundary phù hợp.

#### `modelOrFail()`

```php
$project = $request->modelOrFail(
    'project_id',
    Project::class,
    fn (Builder $query) => $query->where('tenant_id', $request->user()->tenant_id),
);
// Input hợp lệ và cùng tenant: $project là Project.
// Không resolve được: ModelNotFoundException, thường được HTTP layer chuyển thành 404.
```

**Bản chất.** `modelOrFail()` có cùng pipeline lookup và scope với `model()`, nhưng biến trạng thái “không có model” thành exception. Đây là lựa chọn tốt khi controller không có nhánh nghiệp vụ cho `null` và resource bắt buộc phải tồn tại.

**Khi dùng.** Dùng trước khi gọi policy hoặc đọc thuộc tính của model bắt buộc. Đừng dùng nó để thay validation format: input sai kiểu vẫn nên bị chặn bằng Validator/Form Request nếu client cần nhận 422 thay vì 404.

> [!IMPORTANT]
> Tenant scope phải nằm trong query resolver. Resolve model trước rồi mới kiểm tra tenant có thể làm lộ sự tồn tại của record ngoài tenant qua khác biệt status, timing hoặc exception.

#### `models()`

```php
$projects = $request->models(
    'project_ids',
    Project::class,
    fn (Builder $query) => $query->where('tenant_id', $request->user()->tenant_id),
);
// [10, 12, 99] với 99 không thuộc tenant: collection chỉ chứa các model resolve được.
// Kết quả mong đợi: $projects là Eloquent Collection của Project đã tìm thấy.
```

**Bản chất.** `models()` là batch lookup cho một input chứa nhiều identifier. Nó trả collection model thay vì một model đơn; đây không phải phép assert rằng mọi identifier đều tồn tại. Vì database query theo tập giá trị có thể không giữ thứ tự input, nếu thứ tự là một phần contract hãy reorder sau khi resolve hoặc dùng query strategy phù hợp.

**Khi dùng.** Dùng khi endpoint cần tải nhiều resource cùng loại trong một lần request. Validate đây là array, giới hạn số phần tử, loại duplicate và quyết định rõ có reject partial result hay không trước khi gọi helper.

> [!WARNING]
> Nếu mọi ID đều bắt buộc, hãy so sánh số lượng/ID đầu vào với collection trả về và tự trả lỗi nghiệp vụ. `models()` không tự authorize từng model và không thay thế policy.

Typed input helpers gồm `integer()`, `float()`, `boolean()`, `string()`, `date()`, `enum()`/`enums()`, `uuid()`/`ulid()`, `interval()` và `collect()`. Với helper hỗ trợ, `strict: true` trả default khi input không đúng kiểu/giá trị mong đợi; chế độ mặc định có thể cast như `"abc"` thành `0`. Strict parsing vẫn không kiểm tra range, business rule hay tạo validation error; dùng Validator/Form Request khi client cần nhận 422. Một số date/interval parse helper ném `InvalidArgumentException` với giá trị hiện diện nhưng không hợp lệ.

```php
$perPage = $request->integer('per_page', 20, strict: true);
$archived = $request->boolean('archived', default: false, strict: true);
```

## HTTP QUERY route

### `Route::query()`

```php
Route::query('/catalog/search', SearchCatalogController::class)
    ->middleware(['auth', 'throttle:search']);
// GET /catalog/search không match route này; QUERY /catalog/search mới được dispatch.
```

**Bản chất.** `Route::query()` đăng ký một route riêng cho HTTP `QUERY`, phù hợp khi tiêu chí đọc cần nằm trong request body. Nó không biến request thành POST và không thay đổi logic controller: authentication, throttling, CSRF và authorization vẫn phải được thiết kế như các request khác.

**Khi dùng.** Chỉ chọn khi client, gateway, proxy, cache và observability stack của hệ thống đều hiểu `QUERY`. Với public API cần interoperability cao, `GET` với query string hoặc `POST` cho search body thường dễ vận hành hơn.

> [!WARNING]
> `Route::any()` cũng có thể match `QUERY`; route rộng đặt trước hoặc middleware khác nhau có thể làm request đi sai handler. Hãy test route bằng HTTP client thật qua gateway, không chỉ test bằng router unit test.

## Markdown content negotiation

### `wantsMarkdown()` và `acceptsMarkdown()`

```php
$wantsMarkdown = $request->wantsMarkdown();
$acceptsMarkdown = $request->acceptsMarkdown();

if ($wantsMarkdown) {
    return response()->markdown($article->markdown, 200, ['Vary' => 'Accept']);
}

return response()->view('articles.show', ['article' => $article]);
// Accept: text/markdown, text/html => wantsMarkdown() có thể true nếu Markdown được ưu tiên.
// Accept: text/html, text/markdown;q=0.5 => acceptsMarkdown() true nhưng wantsMarkdown() false.
```

**Bản chất.** `wantsMarkdown()` trả lời “Markdown có phải representation được ưu tiên nhất không?”, còn `acceptsMarkdown()` trả lời “client có chấp nhận Markdown không?”. Hai API không kiểm tra quyền và không đảm bảo client sẽ render nội dung.

**Khi dùng.** Dùng `wantsMarkdown()` khi server phải chọn đúng một representation theo thứ tự ưu tiên. Dùng `acceptsMarkdown()` khi Markdown chỉ là một capability trong nhiều lựa chọn và server còn phải xét thêm policy/schema. Khi response thay đổi theo `Accept`, thêm `Vary: Accept` để shared cache không phục vụ nhầm representation.

### `response()->markdown()`

```php
return response()->markdown(
    content: $article->markdown,
    status: 200,
    headers: ['Vary' => 'Accept'],
);
// Output headers: Content-Type: text/markdown; charset=UTF-8
```

**Bản chất.** Response factory tạo HTTP response với media type Markdown và cho phép truyền status/header. Nó không parse Markdown, không chuyển Markdown thành HTML và không sanitize nội dung.

> [!IMPORTANT]
> Nếu Markdown có dữ liệu do người dùng nhập và sau đó được render thành HTML, phải sanitize ở bước chuyển đổi. Content negotiation không phải security boundary.

## JSON API Resources và model discovery

### `make:resource --json-api` và `JsonApiResource`

Laravel 13 có `JsonApiResource` để tạo document theo JSON:API (`application/vnd.api+json`). Tạo resource bằng Artisan:

```shell
php artisan make:resource PostResource --json-api
```

Ví dụ resource khai báo rõ field công khai và relationship:

```php
use Illuminate\Http\Resources\JsonApi\JsonApiResource;

class PostResource extends JsonApiResource
{
    public $attributes = ['title', 'body', 'created_at'];

    public $relationships = [
        'author' => UserResource::class,
    ];
}
// Output data object: type/id/attributes; relationship chỉ xuất khi được allowlist/include.
```

### `toResource()` và `toResourceCollection()`

```php
$single = $post->toResource(PostResource::class);
$many = Post::query()->latest()->paginate()->toResourceCollection(PostResource::class);
// Output mong đợi: JSON:API resource document, không phải mảng model thô.
```

**Bản chất.** `toResource()` serialize một model; `toResourceCollection()` serialize collection/paginator. Không truyền class thì Laravel dò theo convention hoặc metadata như `#[UseResource]`; truyền class tường minh giúp contract không phụ thuộc tên file/namespace.

`JsonApiResource` định nghĩa attributes, relationships, type và id của resource. `?include=author,comments` và sparse fieldsets như `fields[posts]=title,created_at` là input của representation layer, không phải query authorization.

### `JsonApiResource::maxRelationshipDepth()`

```php
JsonApiResource::maxRelationshipDepth(3);

// ?include=author.company.owner.manager vượt quá depth sẽ bị từ chối theo cấu hình.
```

**Khi dùng.** Đặt giới hạn depth khi API cho phép include lồng nhau. Eager-load theo include để tránh N+1, nhưng chỉ load relationship sau khi allowlist và authorize; giới hạn depth không tự chống mọi query nặng.

Chỉ đưa relationship vào allowlist khi thực sự muốn client include được; eager-load theo include để tránh N+1 và giới hạn độ sâu để tránh query/response phình lớn. `includePreviouslyLoadedRelationships()` có thể xuất mọi relation đã eager-load bất kể client yêu cầu, nên dùng cẩn trọng. Resource serialization không tự triển khai filter/sort JSON:API, không authorize field/relationship và không thay policy. Hãy kiểm tra schema compatibility như một phần API versioning.

## Gia hạn TTL mà không đọc rồi ghi lại bằng Cache touch

#### `Cache::touch`

```php
$extended = Cache::touch('report:42', now()->addMinutes(10));

if (! $extended) {
    // Key không tồn tại hoặc store không gia hạn thành công.
}
// Kết quả mong đợi: true nếu store gia hạn thành công; false nếu key không tồn tại.
```

**Bản chất.** `touch()` giữ nguyên value và gia hạn expiration; nhận số giây, `DateInterval` hoặc `DateTimeInterface`. Nó không tạo entry mới. So với `get()` + `put()`, payload không phải đi qua application; so với `remember()`, nó không tính lại value khi miss.

**Khi dùng.** Dùng cho lease-like cache entry hoặc session cache cần kéo dài TTL khi còn hoạt động. Ghi rõ behavior khi trả `false` và khi cache store outage; cache không nên là source of truth cho dữ liệu nghiệp vụ.

> [!WARNING]
> Custom store phải triển khai `touch` đúng contract. Hãy integration-test driver production vì fake/cache driver khác có thể không chứng minh TTL semantics thực tế.

## Schedule nhiều node: default single-server

### `Schedule::alwaysOnOneServer()` và `withoutOverlapping()`

```php
Schedule::alwaysOnOneServer();

Schedule::command('billing:reconcile')
    ->everyFiveMinutes()
    ->withoutOverlapping(10);
// Mỗi tick chỉ một scheduler node giành được lock; cùng task không overlap trong 10 phút.
```

**Bản chất.** `alwaysOnOneServer()` áp `onOneServer()` cho các scheduled task đủ điều kiện được định nghĩa sau đó. `withoutOverlapping(10)` là lock riêng cho cùng task, ngăn lần chạy mới bắt đầu khi lần trước vẫn giữ lock. Một cái giải quyết nhiều node, cái kia giải quyết overlap theo task.

**Khi dùng.** Cần shared lock-capable cache giữa các scheduler node. Đặt default trước các task cần áp dụng; kiểm tra identity command, lock expiry và behavior khi process chết. Hai cơ chế không thay thế idempotency, retry hay recovery của side effect.

## OLAP workload trên Vitess và PlanetScale

### `isVitess()` và `olap()`

```php
$connection = DB::connection('mysql');

if ($connection->isVitess()) {
    $totals = $connection->olap(fn ($connection) =>
        $connection->table('orders')
            ->selectRaw('customer_id, sum(total) as total')
            ->groupBy('customer_id')
            ->get()
    );
} else {
    $totals = $connection->table('orders')
        ->selectRaw('customer_id, sum(total) as total')
        ->groupBy('customer_id')
        ->get();
}
// Output: collection tổng doanh thu theo customer_id; olap không đổi shape dữ liệu.
```

**Bản chất.** `isVitess()` cho biết connection có đang chạy trên Vitess/PlanetScale. `olap()` chuyển context workload cho cả read/write connections trong callback rồi khôi phục OLTP kể cả khi callback ném exception; trên MySQL không dùng Vitess callback vẫn chạy bình thường.

**Khi dùng.** Dùng `olap()` khi query thật sự cần semantics/topology OLAP của Vitess. Nó không phải switch sang replica, không tự tối ưu query và không làm báo cáo nặng phù hợp với request latency. Thường nên đặt báo cáo vào queue/read path riêng và đo query trên topology production.

> [!IMPORTANT]
> `isVitess()` là capability check, không phải proof rằng query đã được tối ưu. Vẫn phải kiểm tra execution plan, giới hạn thời gian và chi phí scan.

## Checklist khi đưa API mới vào production

- Xác minh method/namespace tồn tại trong version đã khóa ở `composer.lock`; nhánh docs `13.x` là rolling.
- Với request helper: tách parse/cast, validation, authorization và persistence allowlist.
- Với HTTP/output: ghi method, status, headers, cache, CSRF và content negotiation.
- Với cache/scheduler/database: xác minh driver, atomicity, consistency, lock topology và hành vi khi process chết.
- Với JSON:API: kiểm tra field/relationship exposure, eager loading, include depth và compatibility.
- Viết integration check trên driver/provider mục tiêu; fake không chứng minh production store hoạt động.

## Ví dụ trọng tâm

Flow dưới đây giữ các boundary tách biệt: validate input trước, resolve trong tenant scope, authorize model, rồi mới trả representation.

```php
$data = $request->validate([
    'project_id' => ['required', 'integer'],
]);

$project = $request->modelOrFail(
    'project_id',
    Project::class,
    fn (Builder $query) => $query->where('tenant_id', $request->user()->tenant_id),
);

$this->authorize('view', $project);

return $request->wantsMarkdown()
    ? response()->markdown($project->description, headers: ['Vary' => 'Accept'])
    : response()->json(['data' => $project->toResource(ProjectResource::class)]);
// Kết quả: input sai nhận 422; thiếu/ngoài tenant nhận 404; bị cấm nhận 403;
// input hợp lệ trả đúng representation theo Accept.
```

Ví dụ này cho thấy các API mới không nên được ghép thành một “magic pipeline”: validation quyết định lỗi input, resolver quyết định lookup có scope, policy quyết định quyền, còn content negotiation chỉ quyết định representation.

## So sánh API gần nghĩa

| API | Khi dùng | Khác biệt cần nhớ |
| --- | --- | --- |
| `model()` | Resource tùy chọn | trả `null`, caller tự quyết định response |
| `modelOrFail()` | Resource bắt buộc | ném exception khi lookup không thành công |
| `models()` | Batch lookup | có thể là partial result; cần validate completeness |
| `wantsMarkdown()` | Chọn Markdown khi đây là format ưu tiên | khác `acceptsMarkdown()` ở thứ tự ưu tiên |
| `acceptsMarkdown()` | Kiểm tra capability của client | true không có nghĩa Markdown là lựa chọn tốt nhất |
| `get()` + `put()` | Cần đọc/biến đổi value rồi ghi lại | tốn payload và có race window hơn `touch()` |
| `touch()` | Chỉ gia hạn TTL của entry hiện có | không tạo key mới và phụ thuộc store |
| `alwaysOnOneServer()` | Nhiều scheduler node | single-server mặc định cho task phía sau |
| `withoutOverlapping()` | Cùng một task không được chạy chồng | không thay thế distributed idempotency |

## Lưu ý khi sử dụng

> [!WARNING]
> API mới/ít dùng phải đối chiếu patch version, driver, middleware và fallback.

## Tham khảo

- [Laravel 13 release notes](https://laravel.com/docs/13.x/releases)
- [Requests](https://laravel.com/docs/13.x/requests)
- [Routing](https://laravel.com/docs/13.x/routing)
- [CSRF protection](https://laravel.com/docs/13.x/csrf)
- [Responses](https://laravel.com/docs/13.x/responses)
- [JSON:API Resources](https://laravel.com/docs/13.x/eloquent-resources)
- [Cache](https://laravel.com/docs/13.x/cache)
- [Database: Vitess OLAP](https://laravel.com/docs/13.x/database#running-analytical-queries-on-vitess)
- [Task Scheduling](https://laravel.com/docs/13.x/scheduling)

- [Tài liệu Laravel 13 — laravel](https://laravel.com/docs/13.x)
- [Quy ước nguồn và version của repo](../../docs/REFERENCES.md)
