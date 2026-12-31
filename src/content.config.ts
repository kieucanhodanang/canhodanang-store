import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { withVideoCover, withListingVideoCover } from './utils/coverVideo';

// Cấu hình tương ứng với public/admin/config.yml.
// Các trường không bắt buộc có thể để trống trong Decap CMS.
const optionalText = z.string().nullish();
const optionalNumber = z.coerce.number().nullish();
const optionalDecimal = z.preprocess(value => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed.replace(',', '.');
}, z.coerce.number().finite().min(0).nullish());
const confirmedDate = z.preprocess(value => value === '' ? null : value, z.coerce.date().nullish());
const optionalDate = z.coerce.date().nullish();

const seoFields = {
  loanCalculator: z.object({
    enabled: z.boolean().optional(),
    title: optionalText,
    bank: optionalText,
    priceMillion: optionalDecimal,
    ratio: optionalDecimal,
    maxRatio: optionalDecimal,
    months: optionalDecimal,
    maxMonths: optionalDecimal,
    years: optionalDecimal, // legacy: convert to months when months is absent
    grace: optionalDecimal,
    support: optionalDecimal,
    rate: optionalDecimal,
  }).nullish(),
  title: z.string(),
  description: z.string().nullish().transform(v => v || ''),
  seoTitle: optionalText,
  focusKeyword: optionalText,
  secondaryKeywords: z.array(z.string()).nullish(),
  locationDescription: optionalText,
  faq: z.array(z.object({ question: z.string(), answer: z.string() })).nullish(),
  contentVideoUrl: optionalText,
  seoDescription: optionalText,
  image: optionalText,
  imageAlt: optionalText,
  ogImage: optionalText,
  ogImageAlt: optionalText,
  date: optionalDate,
  updatedAt: optionalDate,
  status: z.enum(['published', 'draft']).default('published'),
  showOnHome: z.boolean().default(false),
  featured: z.boolean().default(false),
  featuredOrder: optionalNumber,
};

const propertyFields = {
  ...seoFields,
  // Tin bất động sản thiếu cờ này dùng mặc định của CMS. Giữ nguyên lựa chọn ẩn.
  showOnHome: z.boolean().default(true),
  project: optionalText,
  manualProjectName: optionalText,
  // Ghim riêng trong từng dự án; không thay đổi cờ featured của trang chủ.
  pinOnProject: z.boolean().default(false),
  projectPinOrder: optionalNumber,
  // Phân loại riêng cho sản phẩm thuộc Vinhomes Hải Vân Bay.
  subdivision: z.enum(['tinh-van', 'bach-van', 'dao-ngoc', 'vinh-may']).nullish(),
  projectPropertyType: z.enum([
    'biet-thu-don-lap',
    'biet-thu-song-lap',
    'biet-thu-lien-ke',
    'shophouse',
    'can-ho-cao-tang',
    'resort',
  ]).nullish(),
  productCode: optionalText,
  transaction: z.enum(['ban', 'cho-thue', 'cho-thue-ngay']).default('ban'),
  listingStatus: z.enum(['available', 'reserved', 'closed', 'paused']).default('available'),
  suitableAudience: optionalText,
  priceHistory: z.array(z.object({
    date: confirmedDate, price: optionalText, value: optionalDecimal, note: optionalText,
  })).nullish(),
  marketPrices: z.array(z.object({
    area: optionalText, month: optionalText, kind: z.enum(['house','land','apartment']).nullish(),
    group: optionalText, min: optionalDecimal, max: optionalDecimal, samples: optionalDecimal,
    source: optionalText, sourceUrl: optionalText, note: optionalText,
  })).nullish(),
  priceConfirmedAt: confirmedDate,
  listingConfirmedAt: confirmedDate,
  highlightTags: z.array(z.union([z.string(), z.object({ label: optionalText })])).nullish(),
  price: optionalText,
  area: optionalText,
  priceValue: optionalDecimal,
  areaValue: optionalDecimal,
  bedrooms: optionalNumber,
  district: optionalText,
  ward: optionalText,
  oldWard: optionalText,
  address: optionalText,
  googleMapsEmbed: optionalText,
  legal: optionalText,
  direction: optionalText,
  gallery: z.array(z.string()).nullish(),
  // Thư viện ảnh mới từ Decap CMS: giữ đường dẫn và ALT riêng từng ảnh.
  // Khai báo tại propertyFields để cả căn hộ và nhà đất thổ cư đều nhận dữ liệu.
  galleryItems: z.array(z.object({
    image: z.string(),
    imageAlt: optionalText,
  })).nullish(),
};

// Keep existing district data authoritative; areaSlug only fills a missing district.
const apartmentAreaDistricts = {
  'son-tra': 'Sơn Trà',
  'ngu-hanh-son': 'Ngũ Hành Sơn',
  'hai-chau': 'Hải Châu',
  'thanh-khe': 'Thanh Khê',
  'lien-chieu': 'Liên Chiểu',
  'cam-le': 'Cẩm Lệ',
  'hoa-vang': 'Hòa Vang',
  'khu-vuc-khac': 'Khu vực khác',
} as const;

const canHo = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/can-ho' }),
  schema: z.object({
    ...propertyFields,
    areaSlug: z.preprocess(value => value === '' ? null : value,
      z.enum(['son-tra', 'ngu-hanh-son', 'hai-chau', 'thanh-khe', 'lien-chieu', 'cam-le', 'hoa-vang', 'khu-vuc-khac']).nullish()),
    price: z.string().nullish().transform(v => v || ''),
    area: z.string().nullish().transform(v => v || ''),
    address: z.string().nullish().transform(v => v || ''),
    image: z.string().nullish().transform(v => v || ''),
    frontage: optionalText,
    bathrooms: optionalNumber,
    apartmentType: optionalText,
    apartmentFloor: optionalText,
    balconyDirection: optionalText,
    interior: optionalText,
  }).transform(data => withListingVideoCover({
    ...data,
    district: data.district?.trim() ? data.district : data.areaSlug ? apartmentAreaDistricts[data.areaSlug] : data.district,
  })),
});

const duAn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/du-an' }),
  schema: z.object({
    ...seoFields,
    location: z.string(),
    image: z.string(),
    developer: optionalText,
    ownership: optionalText,
    district: optionalText,
    oldDistrict: optionalText,
    ward: optionalText,
    oldWard: optionalText,
    totalArea: optionalText,
    towerCount: optionalText,
    unitCount: optionalText,
    handoverDate: optionalText,
    buildingDensity: optionalText,
    googleMapsEmbed: optionalText,
    showGoogleMap: z.boolean().default(true),
    introSlogan: z.object({
      firstLine: optionalText,
      highlight: optionalText,
      lastLine: optionalText,
    }).nullish(),
    nearbyAmenities: z.array(z.object({
      name: z.string(),
      distance: optionalText,
      travelTime: optionalText,
      note: optionalText,
    })).nullish(),
    floorPlanText: optionalText,
    floorPlanImages: z.array(z.string()).nullish(),
    // Bộ mặt bằng 2D: từng tab có ảnh và nội dung riêng.
    floorPlanItems: z.array(z.object({
      title: z.string(),
      image: z.string(),
      description: optionalText,
      imageAlt: optionalText,
    })).nullish(),
    // Các layer tùy chỉnh của giao diện dự án mới.
    contentLayers: z.array(z.object({
      // Legacy CMS layers retain their original layout; new layers use type.
      enabled: z.boolean().optional(),
      adminLabel: optionalText,
      // Anchor for in-page project navigation; independent of headings for SEO.
      navTarget: z.enum(['none', 'overview', 'gallery', 'floorplan', 'location', 'products', 'contact']).nullish(),
      type: z.enum(['split', 'text-gallery', 'four-images', 'full-image', 'rich-text', 'map-amenities', 'tabs', 'hai-van-zones', 'property-cards', 'related-cards']).optional(),
      heading: optionalText,
      subheading: optionalText,
      text: optionalText,
      layout: z.enum(['split', 'text-gallery', 'full-image']).optional(),
      imageSide: z.enum(['auto', 'left', 'right']).optional(),
      // H - Chỉ Vinhomes Hải Vân Bay: H3 và mô tả cho bốn phân khu (tùy chọn).
      tinhVanTitle: optionalText,
      tinhVanDescription: optionalText,
      bachVanTitle: optionalText,
      bachVanDescription: optionalText,
      daoNgocTitle: optionalText,
      daoNgocDescription: optionalText,
      vinhMayTitle: optionalText,
      vinhMayDescription: optionalText,
      // Kiểu A: URL bài báo, chỉ tạo CTA khi có link hợp lệ.
      articleUrl: optionalText,
      // Kiểu B: ảnh nổi chữ hoặc gallery tiến độ 3 ảnh/hàng.
      galleryStyle: z.enum(['overlay', 'progress-three']).optional(),
      // Kiểu E: tối đa 4 vùng nội dung độc lập, mỗi vùng có H2 và văn bản.
      richTextRegions: z.array(z.object({
        heading: z.string(),
        text: optionalText,
      })).max(5).nullish(),
      images: z.array(z.object({
        image: z.string(),
        captionTitle: optionalText,
        caption: optionalText,
        imageAlt: optionalText,
      })).nullish(),
      tabs: z.array(z.object({
        title: z.string(),
        // Nhãn ngắn trên nút; title giữ làm H3 đầy đủ.
        tabLabel: optionalText,
        image: optionalText,
        imageAlt: optionalText,
        text: optionalText,
      })).nullish(),
      mapEmbed: optionalText,
      amenities: z.array(z.object({
        name: z.string(),
        distance: optionalText,
        travelTime: optionalText,
        note: optionalText,
      })).nullish(),
      dataSource: z.enum(['sale', 'rent', 'news', 'related-projects']).optional(),
      initialCount: z.number().int().min(1).max(30).optional(),
    })).nullish(),
    progressText: optionalText,
    progressItems: z.array(z.object({
      title: z.string(),
      description: optionalText,
      image: optionalText,
      videoUrl: optionalText,
      videoFile: optionalText,
    })).nullish(),
    propertyTypes: z.array(z.string()).nullish(),
    // Ảnh đại diện riêng cho 4 phân khu Vinhomes Hải Vân Bay.
    haiVanZoneImages: z.object({
      tinhVan: optionalText,
      bachVan: optionalText,
      daoNgoc: optionalText,
      vinhMay: optionalText,
    }).nullish(),
    gallery: z.array(z.string()).nullish(),
    logo: optionalText,
    logoAlt: optionalText,
    distributionStatus: z.enum([
      'dang-phan-phoi',
      'sap-mo-ban',
      'ngung-phan-phoi',
    ]).default('dang-phan-phoi'),
    showLogoInFooter: z.boolean().default(true),
    logoOrder: optionalNumber,
    showInMenu: z.boolean().default(true),
  }),
});

const thoCu = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/nha-dat-tho-cu' }),
  schema: z.object({
    ...propertyFields,
    image: z.string().nullish().transform(v => v || ''),
    propertyType: z.string().nullish().transform(v => v || ''),
    district: z.string().nullish().transform(v => v || ''),
    address: z.string().nullish().transform(v => v || ''),
    price: z.string().nullish().transform(v => v || ''),
    area: z.string().nullish().transform(v => v || ''),
    frontage: optionalText,
    floors: optionalNumber,
    roadWidth: z.union([z.string(), z.number()]).transform(String).nullish(),
    interior: optionalText,
    bathrooms: optionalNumber,
  }).transform(withListingVideoCover),
});

const baiViet = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/bai-viet' }),
  schema: z.object({
    ...seoFields,
    date: z.coerce.date(),
    articleAuthor: z.enum(['editorial','specialist']).nullish(),
    newsHubFeatured: z.boolean().default(false),
    newsHubOrder: optionalNumber,
    category: optionalText,
    // URL category is fixed on the first save for new news articles.
    newsUrlCategory: optionalText,
    project: optionalText,
    relatedProjects: z.array(z.string()).nullish(),
    relatedStreets: z.array(z.string()).nullish(),
    relatedWards: z.array(z.string()).nullish(),
    relatedDistricts: z.array(z.string()).nullish(),
    relatedLocationCategories: z.array(z.enum(['can-ho','nha-dat-tho-cu','cho-thue'])).nullish(),
    sidebarCategories: z.array(z.enum(['can-ho', 'nha-dat-tho-cu', 'cho-thue', 'du-an'])).nullish(),
    sidebarPinOrder: optionalNumber,
    contentMode: z.enum(['markdown', 'builder']).default('markdown'),
    contentBlocks: z.array(z.object({
      type: z.enum(['heading', 'text', 'two_columns', 'image', 'highlight']),
      heading: optionalText,
      headingLevel: z.enum(['h2', 'h3']).nullish(),
      text: optionalText,
      image: optionalText,
      imageAlt: optionalText,
      caption: optionalText,
      imageSide: z.enum(['left', 'right']).nullish(),
      columnRatio: z.enum(['50-50', '40-60', '60-40']).nullish(),
      textAlign: z.enum(['left', 'center', 'right', 'justify']).nullish(),
      textColor: optionalText,
      customTextColor: optionalText,
      backgroundTone: z.enum(['none', 'blue', 'cream', 'gray']).nullish(),
    })).nullish(),
  }).transform(withVideoCover),
});

export const collections = {
  'can-ho': canHo,
  'du-an': duAn,
  'nha-dat-tho-cu': thoCu,
  'bai-viet': baiViet,
};
