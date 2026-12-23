# La Paz Hotel & Coffee — Landing Page

Trang web tĩnh giới thiệu khách sạn và cafe La Paz, xây dựng bằng **HTML/CSS/JS thuần** (không sử dụng framework, không có bước build npm/Vite).

## Cấu trúc chính

- `index.html` — Toàn bộ nội dung và cấu trúc trang (desktop & mobile).
- `assets/css/bundle.css` — File CSS duy nhất được nạp trong `index.html` (đã gộp theo thứ tự từ các module trong `assets/css/`).
- `assets/js/bundle.js` — File JS duy nhất được nạp với thuộc tính `defer` trong `index.html` (đã gộp từ các module trong `assets/js/`, đã loại bỏ `document.write()`).
- `assets/images/` — Toàn bộ tài nguyên hình ảnh (`.webp`), chia theo thư mục con:
  - `gallery/` — Ảnh hero và khu vực chung (`hero_1`–`hero_4`, v.v.).
  - `hotel/` — Ảnh khách sạn (đã dùng chung `hotel/2.webp` thay cho `hero_5.webp` trùng lặp).
  - `rooms/` — Ảnh phòng nghỉ.
  - `attractions/` — Ảnh điểm du lịch gần đây.
  - `cafe-products/` — Ảnh menu cafe.
- `logo_lapaz.webp` — Logo chính đã tối ưu dùng cho header & footer.
- `.github/workflows/static.yml` — Luồng tự động deploy lên GitHub Pages.
- `wrangler.jsonc` — Cấu hình deploy Cloudflare.

## Quy tắc quan trọng khi chỉnh sửa (dành cho AI & Developer)

1. **CSS & JS đang chạy từ bundle:**
   - `index.html` chỉ nạp `assets/css/bundle.css` và `assets/js/bundle.js`.
   - Nếu chỉnh sửa các file module con trong `assets/css/` hoặc `assets/js/`, **bắt buộc phải gộp lại** vào `bundle.css` / `bundle.js` (hoặc sửa trực tiếp trong bundle nếu chỉ tinh chỉnh nhanh).
   - Không dùng lại `document.write()` hay `@import` dây chuyền trong CSS.
2. **Đường dẫn ảnh:**
   - Toàn bộ ảnh nằm trong `assets/images/...`. Không sử dụng đường dẫn cũ `photos/...`.
   - Không tạo lại ảnh trùng lặp với `assets/images/hotel/2.webp` (trước đây là `hero_5.webp`).
3. **An toàn giao diện:**
   - Trước khi commit thay đổi UI/UX, luôn kiểm tra lại cả bản Desktop và Mobile để đảm bảo không vỡ layout và không phát sinh lỗi `404` trong Console/Network.

## Chạy thử ở local

```bash
python3 -m http.server 8000