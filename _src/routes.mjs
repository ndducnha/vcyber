// Bảng định tuyến song ngữ. Mỗi trang có một id dùng trong nội dung (href: '@id').
// parent dùng để dựng breadcrumb.
export const SITE_URL = 'https://vcyber.vn';

export const ROUTES = {
  home:          { vi: '/',                                   en: '/en/' },
  barcode:       { vi: '/giai-phap/ma-so-ma-vach/',           en: '/en/solutions/barcodes-gtin/',             parent: 'solutions' },
  traceability:  { vi: '/giai-phap/truy-xuat-nguon-goc/',     en: '/en/solutions/traceability/',              parent: 'solutions' },
  elabel:        { vi: '/giai-phap/nhan-dien-tu/',            en: '/en/solutions/electronic-labels/',         parent: 'solutions' },
  dpp:           { vi: '/giai-phap/ho-chieu-so/',             en: '/en/solutions/digital-product-passport/',  parent: 'solutions' },
  uid:           { vi: '/giai-phap/uid-nd-372/',              en: '/en/solutions/uid-decree-372/',            parent: 'solutions' },
  datasec:       { vi: '/giai-phap/an-toan-du-lieu/',         en: '/en/solutions/data-security-signing-keys/', parent: 'solutions' },
  regulations:   { vi: '/quy-dinh/',                          en: '/en/regulations/' },
  process:       { vi: '/quy-trinh/',                         en: '/en/process/' },
  pricing:       { vi: '/bang-gia/',                          en: '/en/pricing/' },
  tools:         { vi: '/cong-cu/',                           en: '/en/tools/' },
  insights:      { vi: '/kien-thuc/',                         en: '/en/insights/' },
  'art-qr':      { vi: '/kien-thuc/qr-gioi-thieu-hay-qr-truy-xuat/',      en: '/en/insights/marketing-qr-or-traceability-qr/',       parent: 'insights' },
  'art-label':   { vi: '/kien-thuc/nhan-dien-tu-va-truy-xuat-nguon-goc/', en: '/en/insights/electronic-labels-vs-traceability/',     parent: 'insights' },
  'art-uid':     { vi: '/kien-thuc/nghi-dinh-372-doanh-nghiep-can-lam-gi/', en: '/en/insights/decree-372-what-businesses-must-do/', parent: 'insights' },
  faq:           { vi: '/hoi-dap/',                           en: '/en/faq/' },
  about:         { vi: '/ve-chung-toi/',                      en: '/en/about/' },
  contact:       { vi: '/lien-he/',                           en: '/en/contact/' },
  terms:         { vi: '/dieu-khoan/',                        en: '/en/terms/' },
  products:      { vi: '/san-pham/',                          en: '/en/products/' },
  oka:           { vi: '/san-pham/oka/',                      en: '/en/products/oka/',                        parent: 'products' },
  oki:           { vi: '/san-pham/oki/',                      en: '/en/products/oki/',                        parent: 'products' },
  tinhhoaviet:   { vi: '/san-pham/tinh-hoa-viet/',            en: '/en/products/tinh-hoa-viet/',              parent: 'products' },
  luckymap:      { vi: '/san-pham/lucky-map/',                en: '/en/products/lucky-map/',                  parent: 'products' },
};

// "solutions" không có trang tổng; breadcrumb trỏ về khối giải pháp trên trang chủ.
export const VIRTUAL_PARENTS = {
  solutions: { vi: '/#giai-phap', en: '/en/#giai-phap' },
};
