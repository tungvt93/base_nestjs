# Base NestJS API

Starter NestJS API theo kiến trúc sạch thực dụng. Xem `prd.md` và thư mục `docs/` cho bối cảnh đầy đủ.

## Yêu cầu

- Node.js LTS
- npm
- Docker và Docker Compose (cho Postgres + Redis local)

## Bootstrap local trên host (khuyến nghị)

1. Sao chép biến môi trường:

   ```bash
   cp .env.example .env
   ```

   Chỉnh `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (tối thiểu 32 ký tự). `DATABASE_URL` và `REDIS_URL` mặc định trong `.env.example` dành cho app chạy trên host, kết nối tới Postgres + Redis được publish ra `localhost`.

2. Chạy Postgres và Redis:

   ```bash
   docker compose up -d postgres redis
   ```

3. Cài dependency và migrate:

   ```bash
   npm install
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   ```

4. Chạy API:

   ```bash
   npm run start:dev
   ```

Ứng dụng lắng nghe cổng từ biến `PORT` sau khi đã nạp và validate env qua `ConfigModule`.

### Queue (BullMQ) và Redis

- Khi chạy app bình thường (`start:dev` / `start:prod`), `QueueModule` nạp worker mẫu `example` và cron heartbeat (mỗi phút) nếu **không** đặt `QUEUE_DISABLED=true`.
- Cần Redis đạt được qua `REDIS_URL` (ví dụ sau `docker compose up -d postgres redis`).
- Jest / e2e mặc định đặt `QUEUE_DISABLED=true` trong `test/setup-env.ts` để không bắt buộc Redis khi chạy test.

### Docker image cho app

`docker-compose.yml` trong task này chỉ bootstrap hạ tầng local (`postgres`, `redis`), chưa khai báo `app` service. Vì vậy:

- Nếu app chạy trên host: dùng `.env.example` -> `.env` với `localhost`.
- Nếu app chạy trong container: không dùng nguyên xi `.env` host-mode ở trên. Bên trong container, `localhost` là chính container app.

Env container-safe tối thiểu khi app nằm trong cùng Docker network với service `postgres` và `redis`:

```bash
DATABASE_URL="postgresql://postgres:postgres@postgres:5432/base_nestjs?schema=public"
REDIS_URL="redis://redis:6379"
JWT_ACCESS_SECRET="replace-with-at-least-32-characters"
JWT_REFRESH_SECRET="replace-with-at-least-32-characters"
NODE_ENV=production
PORT=3000
```

Build image:

```bash
docker build -t base-nestjs:local .
```

Muốn chạy app container thật, cần đồng thời bảo đảm:

- Container app nằm trên network có thể resolve `postgres` / `redis` nếu bạn dùng service names như trên.
- Hoặc bạn truyền một `DATABASE_URL` / `REDIS_URL` khác trỏ tới endpoint mà container app thực sự reach được.

Tài liệu này không giả định sẵn một lệnh `docker run` duy nhất cho mọi máy, để tránh nhầm giữa host-mode và container-mode.

`Dockerfile` dùng multi-stage: build Prisma client + `nest build`, stage production chỉ cài dependency production.

## Cài đặt (tóm tắt)

```bash
npm install
```

## Scripts

| Lệnh | Mô tả |
|------|--------|
| `npm run build` | Biên dịch Nest (`nest build`) |
| `npm run start` | Chạy production build |
| `npm run start:dev` | Chế độ watch |
| `npm run start:debug` | Debug + watch |
| `npm run start:prod` | `node dist/main` |
| `npm run lint` | ESLint (có `--fix`) |
| `npm run format` | Prettier |
| `npm test` | Jest |
| `npm run test:e2e` | E2E Jest |
| `npm run prisma:generate` | `prisma generate` |
| `npm run prisma:migrate` | `prisma migrate dev` |
| `npm run prisma:deploy` | `prisma migrate deploy` |
| `npm run prisma:seed` | Seed DB (`tsx prisma/seed.ts`) |

## Biến môi trường bắt buộc

- `NODE_ENV`
- `PORT`
- `DATABASE_URL`
- `REDIS_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`

Xem `.env.example` cho tùy chọn (queue, Swagger, JWT expiry, v.v.).
