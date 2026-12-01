# MineHost – Minecraft Server Hosting Platform

Đồ án cơ sở: nền tảng cho phép người dùng tạo và quản lý server Minecraft qua giao diện web. Mỗi server chạy trong một container Docker riêng, được điều khiển bằng Docker Engine API.

## Chức năng

- Đăng ký, đăng nhập bằng JWT
- Tạo server Minecraft (vanilla, paper, forge, fabric) với phiên bản lấy từ danh sách của Mojang
- Tự chọn phiên bản Java phù hợp (Java 8 / 17 / 21) theo phiên bản Minecraft
- Tự cấp cổng game và cổng RCON, không trùng giữa các server
- Khởi động, dừng, restart, xoá server
- Tự đồng bộ trạng thái với Docker (phát hiện container bị dừng hoặc bị xoá ngoài hệ thống)
- Console thời gian thực qua WebSocket và gửi lệnh qua RCON
- Xem và sửa `server.properties`, `whitelist.json`, `ops.json`
- Theo dõi CPU/RAM và biểu đồ biến động
- Lịch sử sự kiện của từng server
- Giới hạn số server mỗi tài khoản

## Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Backend | NestJS, TypeORM, PostgreSQL, dockerode, Socket.IO, JWT |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, xterm.js, Recharts |
| Hạ tầng | Docker (image `itzg/minecraft-server`), giao thức RCON |

## Kiến trúc

```
Trình duyệt (React) ──HTTP/WebSocket──> Backend NestJS ──> PostgreSQL
                                             │
                                             ├──> Docker Engine API ──> Container Minecraft (mỗi server một container)
                                             └──> RCON (127.0.0.1) ──> lệnh console
```

Mỗi server có một volume Docker riêng (`mc-<id>-data`) nên dữ liệu thế giới được giữ khi dừng hoặc restart.

## Cấu trúc thư mục

```
minecraft-hosting-backend/backend     Mã nguồn backend NestJS
minecraft-hosting-frontend/frontend   Mã nguồn frontend React
deploy/                               Cấu hình nginx và systemd để deploy lên máy ảo
```

## Chạy trên máy (Windows / macOS / Linux)

Yêu cầu: Node.js 20+, Docker Desktop đang chạy.

### 1. Backend

```bash
cd minecraft-hosting-backend/backend
cp .env.example .env        # sửa JWT_SECRET và mật khẩu DB
docker compose up -d        # chạy PostgreSQL
npm install
npm run start:dev           # chạy tại http://localhost:3000
```

### 2. Frontend

```bash
cd minecraft-hosting-frontend/frontend
npm install
npm run dev                 # mở địa chỉ hiện ra, thường là http://localhost:5173
```

### 3. Chạy kiểm thử (backend)

```bash
cd minecraft-hosting-backend/backend
npm run test
```

Các nhóm test: chọn Java theo phiên bản, kiểm tra phiên bản Minecraft, cấp cổng (kể cả tạo đồng thời), đồng bộ trạng thái Docker.

## Chơi thử

Tạo server trên giao diện, sau khi trạng thái là "Đang chạy", mở Minecraft, chọn Multiplayer, thêm server `localhost:<cổng game>` (cổng hiển thị trong tab Tổng quan) rồi vào chơi.

## Bảo mật

- Mật khẩu RCON được sinh ngẫu nhiên cho từng server; cổng RCON chỉ mở ở `127.0.0.1`
- File Browser chỉ cho phép đúng 3 file cấu hình, không nhận đường dẫn tuỳ ý (chống path traversal)
- `JWT_SECRET` bắt buộc khi chạy production
- Không đưa file `.env` lên Git

## Deploy

Xem thư mục `deploy/` (cấu hình nginx và systemd) để chạy trên một máy ảo Linux có Docker. Backend phải chạy trực tiếp trên máy đó vì cần điều khiển Docker của máy chủ.

## Hạn chế hiện tại

- Dùng image `itzg/minecraft-server` để tải JAR thay vì tự tải trực tiếp từ Mojang/PaperMC
- Dùng `synchronize` của TypeORM thay vì migration
- Chạy trên một máy chủ duy nhất (single-node)

## Tác giả

Nguyễn Thanh Sang - Cao Hoài Hoàng Quân - Võ Phạm Hoàng Duy – Trường Đại học Kinh Tế Công Nghiệp Long An
