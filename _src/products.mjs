// Dữ liệu dùng chung cho thẻ sản phẩm (không phụ thuộc ngôn ngữ).
// logo: biểu tượng ứng dụng trong /assets/products (hoặc đường dẫn tuyệt đối bắt đầu bằng /).
// name: chuỗi, hoặc { vi, en } khi tên khác nhau theo ngôn ngữ.
// Không có biểu tượng chính thức → hiển thị ký hiệu chữ (mark).
export const PRODUCTS = {
  // Nền tảng truy xuất nguồn gốc & nhãn điện tử mang thương hiệu VCyber (trước đây là VLabel).
  platform:    { name: { vi: 'Nền tảng truy xuất & nhãn điện tử', en: 'Traceability & E-Label Platform' }, badge: 'Traceability & E-Label', page: 'platform', logo: '/assets/brand/Vcyber_Logo_256.webp', accent: 'blue' },
  oki:         { name: 'OKI',           badge: 'Secure Communication',    page: 'oki',         logo: 'oki-icon.svg',       accent: 'cyan' },
  oka:         { name: 'OKA',           badge: 'Storage & Data',          page: 'oka',         logo: 'oka-icon.svg',       accent: 'violet' },
  tinhhoaviet: { name: 'Tinh Hoa Việt', badge: 'Community Platform',      page: 'tinhhoaviet', logo: 'tinh-hoa-viet-icon.svg', accent: 'gold' },
  luckymap:    { name: 'Lucky Map',     badge: 'Experimental Application', page: 'luckymap',   logo: null, mark: 'LM', accent: 'orange' },
};
