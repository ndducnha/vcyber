# VCyber Technology — website (vcyber.vn)

Website tĩnh song ngữ (VI mặc định tại `/`, EN tại `/en/`). Nội dung theo
`Đề xuất nội dung website vcyber.vn (export).md` (12/2026), giao diện theo bộ nhận diện trong `Vcyber_Logo_Brand_Kit 2/`.
HTML được sinh sẵn bởi một script Node không phụ thuộc package, nên deploy thẳng
lên GitHub Pages, không cần bước build trên server.

## Cấu trúc

```
_src/                     nguồn (Jekyll của GitHub Pages bỏ qua thư mục bắt đầu bằng "_")
  content/vi.mjs          TOÀN BỘ nội dung tiếng Việt  ← sửa nội dung ở đây
  content/en.mjs          bản tiếng Anh, cùng cấu trúc với vi.mjs
  routes.mjs              bảng URL VI/EN của mọi trang
  products.mjs            tên, badge, biểu tượng của 4 sản phẩm khác (OKA, OKI, Tinh Hoa Việt, Lucky Map)
  icons.mjs               bộ icon SVG
  build.mjs               trình sinh HTML (layout + các loại section)
  standalone/oka.vi.html  landing OKA viết tay, build chép nguyên vào /san-pham/oka/ ← sửa trang OKA (VI) ở đây
  check-links.mjs         kiểm tra link/anchor nội bộ sau khi build
assets/css/site.css       giao diện (biến màu ở :root)
assets/js/site.js         menu, dropdown, lọc bài viết, form liên hệ, 5 công cụ ở /cong-cu/
assets/brand|products|img logo, biểu tượng ứng dụng, ảnh founder, ảnh OG
index.html, en/, giai-phap/, …  ← FILE SINH RA, không sửa tay
_legacy/                  website cũ (giữ lại để tham chiếu, không được index)
```

## Sửa nội dung và build

```bash
node _src/build.mjs          # sinh lại toàn bộ HTML, sitemap.xml, robots.txt, 404
node _src/check-links.mjs    # phải báo "0 problems"
python3 -m http.server 8000  # xem tại http://localhost:8000
```

Yêu cầu Node ≥ 18. Mỗi trang là một mảng `sections`; mỗi section có `type`
(hero, grid, faq, cta, …) tương ứng một hàm render trong `build.mjs`.
Liên kết nội bộ viết dạng `'@id'` (ví dụ `'@traceability'`, `'@contact?topic=elabel'`),
build sẽ tự đổi sang URL đúng ngôn ngữ. Khi thêm/sửa chuỗi ở `vi.mjs`, sửa chuỗi
tương ứng ở `en.mjs` (hai file phải cùng cấu trúc). Không dùng dấu gạch dài (—), gạch ngắn (–) hay "--" trong nội dung: build sẽ báo lỗi.

URL cũ (trước 12/2026) được giữ bằng trang chuyển hướng `noindex`, khai báo ở `REDIRECTS` trong `build.mjs`.

## Deploy (GitHub Pages)

Commit cả file sinh ra rồi push lên nhánh đang publish (Settings → Pages →
Deploy from a branch, thư mục `/ (root)`). File `CNAME` giữ tên miền `vcyber.vn`.

## Màu và nhận diện

Lấy từ `Vcyber_Logo_Brand_Kit 2/05_Documentation/README.md`:
Navy `#051F4D` · Blue `#0A4498` · Cyan `#00C7FF` · Golden orange `#FFB200` · Orange `#FF6500`.
Phong cách tham chiếu gs1au.org: tiêu đề in hoa đậm, khối màu đặc, header hai tầng, hero trong khung navy. Nút chính nền cam đậm `#CC4E00` chữ trắng (đạt WCAG AA);
chữ cam nhỏ trên nền trắng dùng `#C44A00`. Font: Montserrat (thay cho Gotham của GS1, có đủ dấu tiếng Việt).

## Form liên hệ

Chưa có backend nên form **không giả lập gửi thành công**: kiểm tra dữ liệu phía
trình duyệt, rồi mở ứng dụng email của người dùng với nội dung soạn sẵn
(`mailto:`), và ghi rõ điều này trên form. Khi có backend, đổi phần submit trong
`assets/js/site.js` và bổ sung kiểm tra phía server, chống spam.

## Cần xác nhận trước khi public (Phần AB của tài liệu nội dung)

- [x] Email liên hệ: `vcyber.company@gmail.com`.
- [x] Hotline: `0946 678 911`. Địa điểm: Hà Nội và TP. Hồ Chí Minh.
- [ ] Tên pháp lý, địa chỉ đăng ký: chưa đưa lên footer.
- [ ] Nền tảng truy xuất & nhãn điện tử VCyber (trước đây là VLabel): xác nhận tên gọi chính thức, link web/ứng dụng di động mới nếu có (hiện chưa đặt link ngoài).
- [ ] Lucky Map: chưa có biểu tượng chính thức (đang dùng ký hiệu chữ "LM").
- [ ] Biểu tượng OKI, OKA, Tinh Hoa Việt được cắt từ logo trên website cũ; nên thay bằng icon gốc của ứng dụng.
- [ ] Ảnh chụp màn hình thật của các ứng dụng (hiện chưa dùng; các màn hình trên hero đều gắn nhãn "Giao diện minh họa").
- [ ] Ảnh chân dung founder (`assets/img/founder.jpg`, lấy từ website cũ): xác nhận quyền sử dụng.
- [ ] OKI: thống nhất claim mã hóa giữa website OKI và Google Play Data Safety.
- [ ] Chính sách quyền riêng tư đầy đủ (trang hiện tại là bản tạm, `noindex`); chính sách riêng cho OKA.
- [ ] Vai trò NBC/NCBT, Fanvity trên trang Chuyên gia hỗ trợ (/chuyen-gia-ho-tro/): tên đơn vị, chức danh đang có hiệu lực. TS. Nhã chỉ được giới thiệu là người hỗ trợ chuyên môn cho VCyber, không phải Founder/CEO hay cố vấn chính thức.
- [ ] Câu "Công nghệ chỉ thực sự có giá trị…" đang trình bày là tuyên ngôn thương hiệu (không ký tên cá nhân).
- [ ] Proofread bản tiếng Anh.
