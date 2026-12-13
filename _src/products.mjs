// Dữ liệu dùng chung cho thẻ sản phẩm (không phụ thuộc ngôn ngữ).
// logo: biểu tượng ứng dụng trong /assets/products (hoặc đường dẫn tuyệt đối bắt đầu bằng /).
// name: chuỗi, hoặc { vi, en } khi tên khác nhau theo ngôn ngữ.
// Không có biểu tượng chính thức → hiển thị ký hiệu chữ (mark).
export const PRODUCTS = {
  oka:         { name: 'OKA',           badge: 'Secure Documents',        page: 'oka',         logo: 'oka-icon.svg',       accent: 'violet' },
  oki:         { name: 'OKI',           badge: 'Team Messaging',          page: 'oki',         logo: 'oki-icon.svg',       accent: 'cyan' },
  tinhhoaviet: { name: 'Tinh Hoa Việt', badge: 'Community Platform',      page: 'tinhhoaviet', logo: 'tinh-hoa-viet-icon.svg', accent: 'gold' },
  luckymap:    { name: 'Lucky Map',     badge: 'Experimental Application', page: 'luckymap',   logo: null, mark: 'LM', accent: 'orange' },
};
