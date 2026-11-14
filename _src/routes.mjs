// Bảng định tuyến song ngữ. Mỗi trang có một id dùng trong nội dung (href: '@id').
// parent dùng để dựng breadcrumb.
export const SITE_URL = 'https://vcyber.vn';

export const ROUTES = {
  home:          { vi: '/',                                   en: '/en/' },
  traceability:  { vi: '/giai-phap/truy-xuat-nguon-goc/',     en: '/en/solutions/traceability/',              parent: 'solutions' },
  elabel:        { vi: '/giai-phap/nhan-dien-tu/',            en: '/en/solutions/electronic-labels/',         parent: 'solutions' },
  dpp:           { vi: '/giai-phap/ho-chieu-so-san-pham/',    en: '/en/solutions/digital-product-passport/',  parent: 'solutions' },
  iot:           { vi: '/giai-phap/tich-hop-du-lieu-iot/',    en: '/en/solutions/data-integration-iot/',      parent: 'solutions' },
  industries:    { vi: '/nganh-ung-dung/',                    en: '/en/industries/',                          parent: 'solutions' },
  software:      { vi: '/dich-vu/phat-trien-phan-mem/',       en: '/en/services/software-engineering/' },
  security:      { vi: '/dich-vu/an-ninh-mang/',              en: '/en/services/cybersecurity/',              parent: 'software' },
  ai:            { vi: '/dich-vu/ai-va-cong-nghe-moi/',       en: '/en/services/ai-emerging-technologies/',   parent: 'software' },
  products:      { vi: '/san-pham/',                          en: '/en/products/' },
  platform:      { vi: '/san-pham/nen-tang-truy-xuat-nhan-dien-tu/', en: '/en/products/traceability-e-label-platform/', parent: 'products' },
  oki:           { vi: '/san-pham/oki/',                      en: '/en/products/oki/',                        parent: 'products' },
  oka:           { vi: '/san-pham/oka/',                      en: '/en/products/oka/',                        parent: 'products' },
  tinhhoaviet:   { vi: '/san-pham/tinh-hoa-viet/',            en: '/en/products/tinh-hoa-viet/',              parent: 'products' },
  luckymap:      { vi: '/san-pham/lucky-map/',                en: '/en/products/lucky-map/',                  parent: 'products' },
  about:         { vi: '/ve-chung-toi/',                      en: '/en/about/' },
  founder:       { vi: '/chuyen-gia-ho-tro/',                 en: '/en/expert-support/',                             parent: 'about' },
  process:       { vi: '/quy-trinh/',                         en: '/en/process/',                             parent: 'about' },
  faq:           { vi: '/cau-hoi-thuong-gap/',                en: '/en/faq/',                                 parent: 'about' },
  insights:      { vi: '/kien-thuc/',                         en: '/en/insights/' },
  'art-qr':      { vi: '/kien-thuc/qr-khong-phai-he-thong-truy-xuat/',   en: '/en/insights/qr-code-is-not-a-traceability-system/',     parent: 'insights' },
  'art-label':   { vi: '/kien-thuc/nhan-dien-tu-va-truy-xuat-nguon-goc/', en: '/en/insights/electronic-labels-vs-traceability/',       parent: 'insights' },
  'art-field':   { vi: '/kien-thuc/du-lieu-hien-truong-qr-iot-camera/',  en: '/en/insights/field-data-capture-qr-rfid-sensors-ai-camera/', parent: 'insights' },
  contact:       { vi: '/lien-he/',                           en: '/en/contact/' },
  privacy:       { vi: '/chinh-sach-quyen-rieng-tu/',         en: '/en/privacy-policy/',                      noindex: true },
};

// "solutions" không có trang tổng; breadcrumb trỏ về khối giải pháp trên trang chủ.
export const VIRTUAL_PARENTS = {
  solutions: { vi: '/#giai-phap', en: '/en/#giai-phap' },
};
