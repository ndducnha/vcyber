# VCyber — Trang chủ redesign (tĩnh, HTML/CSS/JS thuần)

Bản tái dựng trang chủ VCyber theo tông **tím + đen**, điểm nhấn là **hero địa
cầu tương tác** vẽ bằng `<canvas>`. Toàn bộ chỉ dùng **HTML + CSS + JavaScript
thuần** — không Next.js, React, TypeScript, không npm, không build step — deploy
trực tiếp lên **GitHub Pages**.

## Cấu trúc

```
vcyber-redesign/
├── index.html      # Toàn bộ trang chủ (semantic HTML)
├── styles.css      # CSS: biến màu (tokens), flex/grid, media query, keyframes
├── script.js       # JS thuần: địa cầu canvas, scroll-reveal, node cards, menu mobile
└── assets/         # Ảnh/icon/logo + earth-marble.jpg (texture Trái Đất, đã resize 1024px)
```

Fonts nạp qua Google Fonts (`<link>`): **Be Vietnam Pro** + **JetBrains Mono**.
Mọi đường dẫn đều **tương đối** (`assets/...`) → chạy đúng cả khi deploy trong
repository con `https://username.github.io/repository-name/`.

## Hero địa cầu (script.js)

Port nguyên thuật toán từ file tham chiếu, thuần canvas (không three.js/WebGL):

- **Fibonacci sphere** ~17.000 điểm; dò đất liền bằng màu từ `earth-marble.jpg`
  (đất = pixel không thiên xanh dương), bỏ điểm biển.
- Chiếu mỗi frame: xoay quanh trục Y (`yaw`) + nghiêng trục X `-0.34 rad`,
  `sx = cx - x1*R`, `sy = cy - y1*R`, chỉ vẽ nửa cầu trước; kèm graticule + vòng khí quyển.
- **Việt Nam** tô **đỏ** dạng chữ S (point-in-polygon + lấy mẫu dày 0.35°).
- **Hoàng Sa & Trường Sa**: 2 chấm **vàng** cố định.
- **Marker "Vcyber / VIỆT NAM"** vàng bám theo bắc VN (chỉ hiện ở mặt trước).
- **8 node** dịch vụ/sản phẩm bay theo quỹ đạo elip — bấm để mở thẻ thông tin ở
  tâm (nút X / phím Esc để đóng). Rê chuột vào sân khấu → tạm dừng xoay.
- **Auto-aim + hold**: khi tải trang, quay Việt Nam ra chính giữa, giữ **2 giây**
  rồi mới bắt đầu xoay.

## Song ngữ (VI / EN)

Trang hỗ trợ 2 ngôn ngữ, chuyển bằng nút **VI/EN** ở header (không cần tải lại
trang). Lựa chọn được lưu vào `localStorage`. Có thể deep-link bằng query:
`index.html?lang=en` hoặc `index.html?lang=vi`. Toàn bộ chuỗi dịch nằm trong đối
tượng `I18N` của `script.js`.

## Chạy local

> ⚠️ Quả cầu đọc dữ liệu điểm ảnh của `earth-marble.jpg` (`getImageData`). Trình
> duyệt **chặn thao tác này khi mở bằng `file://`** (canvas bị "taint"). Khi đó
> địa cầu tự chuyển sang chế độ chấm sáng dự phòng (không có bản đồ đất liền).
> Để thấy **đầy đủ bản đồ + Việt Nam đỏ**, hãy chạy qua HTTP:

```bash
cd vcyber-redesign
python3 -m http.server 8000
# mở http://localhost:8000
```

(hoặc `npx serve .`). Mở trực tiếp `index.html` vẫn chạy — chỉ là địa cầu ở chế
độ dự phòng. **Trên GitHub Pages (HTTP) thì hiển thị đầy đủ.**

## Deploy lên GitHub Pages

1. Tạo repository mới trên GitHub (ví dụ `vcyber-home`).
2. Đưa **nội dung bên trong thư mục `vcyber-redesign/`** lên nhánh `main` (để
   `index.html` nằm ở gốc repo):

   ```bash
   cd vcyber-redesign
   git init
   git add .
   git commit -m "VCyber homepage redesign (static)"
   git branch -M main
   git remote add origin https://github.com/<username>/vcyber-home.git
   git push -u origin main
   ```

3. Trên GitHub: **Settings → Pages**.
4. **Build and deployment → Source**: chọn **Deploy from a branch**.
5. Chọn branch **`main`**, folder **`/ (root)`**, bấm **Save**.
6. Chờ ~1 phút → website tại `https://<username>.github.io/vcyber-home/`.

Không cần build command, không GitHub Action, không runtime — chỉ file tĩnh.

## Ghi chú

- `earth-marble.jpg` đã được resize xuống **1024×512 (~140KB)** từ bản gốc ~1.4MB;
  thuật toán không đổi (nội bộ chỉ đọc ở 400×200).
- Logo giữ nguyên bản thương hiệu gốc (`assets/logo-brand.svg`).
- Tôn trọng `prefers-reduced-motion`: tắt animation reveal/pulse cho người dùng
  chọn giảm chuyển động.
