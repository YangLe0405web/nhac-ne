export interface DestinationHotspots {
  name: string;
  aliases: string[];
  spots: string[];
}

export const VIETNAM_HOTSPOTS: DestinationHotspots[] = [
  {
    name: 'Đà Lạt',
    aliases: ['da lat', 'dalat', 'lam dong'],
    spots: [
      'Quảng trường Lâm Viên',
      'Hồ Xuân Hương',
      'Đồi chè Cầu Đất',
      'Chợ đêm Đà Lạt',
      'Thung lũng Tình Yêu',
      'Làng Cù Lần',
      'Cây thông cô đơn',
      'Nhà thờ Con Gà',
      'Tiệm bánh Cối Xay Gió',
      'Săn mây Cầu Đất',
    ],
  },
  {
    name: 'Vũng Tàu',
    aliases: ['vung tau', 'vungtau', 'ba ria'],
    spots: [
      'Bãi Sau (Thùy Vân)',
      'Tượng Chúa Kitô Vua',
      'Ngọn Hải Đăng Vũng Tàu',
      'Mũi Nghinh Phong',
      'Đồi Con Heo',
      'Hẻm Trần Phú',
      'Bánh khọt Gốc Vú Sữa',
      'Bến thuyền Marina',
    ],
  },
  {
    name: 'Đà Nẵng',
    aliases: ['da nang', 'danang'],
    spots: [
      'Bà Nà Hills – Cầu Vàng',
      'Cầu Rồng (phun lửa cuối tuần)',
      'Biển Mỹ Khê',
      'Bán đảo Sơn Trà – Chùa Linh Ứng',
      'Ngũ Hành Sơn',
      'Chợ Cồn (ẩm thực)',
      'Cầu Tình Yêu',
      'Bãi Rạng',
    ],
  },
  {
    name: 'Hội An',
    aliases: ['hoi an', 'hoian', 'quang nam'],
    spots: [
      'Phố cổ Hội An',
      'Chùa Cầu',
      'Rừng dừa Bảy Mẫu',
      'Thả hoa đăng sông Hoài',
      'Biển An Bàng',
      'Bánh mì Phượng',
      'Chợ đêm Nguyễn Hoàng',
    ],
  },
  {
    name: 'Nha Trang',
    aliases: ['nha trang', 'nhatrang', 'khanh hoa'],
    spots: [
      'VinWonders Nha Trang',
      'Tháp Bà Ponagar',
      'Đảo Hòn Mun (lặn ngắm san hô)',
      'Viện Hải Dương Học',
      'Tháp Trầm Hương',
      'Chợ Đầm',
      'Hòn Chồng',
    ],
  },
  {
    name: 'Phú Quốc',
    aliases: ['phu quoc', 'phuquoc', 'kien giang'],
    spots: [
      'Cáp treo Hòn Thơm',
      'Grand World Phú Quốc',
      'Thị trấn Hoàng Hôn (Cầu Hôn)',
      'Bãi Sao',
      'Sunset Sanato',
      'Chợ đêm Phú Quốc',
      'Làng chài Hàm Ninh',
    ],
  },
  {
    name: 'Sa Pa',
    aliases: ['sapa', 'sa pa', 'lao cai'],
    spots: [
      'Đỉnh Fansipan',
      'Bản Cát Cát',
      'Nhà thờ Đá Sa Pa',
      'Sun Plaza',
      'Đèo Ô Quy Hồ',
      'Thác Bạc',
      'Bản Tả Van',
    ],
  },
  {
    name: 'Hà Nội',
    aliases: ['ha noi', 'hanoi', 'hn'],
    spots: [
      'Hồ Hoàn Kiếm – Phố đi bộ',
      'Phố cổ Tạ Hiện',
      'Văn Miếu – Quốc Tử Giám',
      'Hồ Tây (đạp vịt / ngắm hoàng hôn)',
      'Lăng Chủ tịch Hồ Chí Minh',
      'Phố đường tàu',
      'Chùa Trấn Quốc',
    ],
  },
  {
    name: 'TP.HCM',
    aliases: ['tphcm', 'tp hcm', 'sai gon', 'saigon', 'ho chi minh', 'hcm'],
    spots: [
      'Phố đi bộ Nguyễn Huệ',
      'Bến Bạch Đằng (Waterbus)',
      'Dinh Độc Lập',
      'Nhà thờ Đức Bà & Bưu điện TP',
      'Landmark 81',
      'Chợ Bến Thành',
      'Thảo Cầm Viên',
    ],
  },
  {
    name: 'Hạ Long',
    aliases: ['ha long', 'halong', 'quang ninh'],
    spots: [
      'Du thuyền Vịnh Hạ Long',
      'Hang Sửng Sốt',
      'Đảo Ti Tốp',
      'Bảo tàng Quảng Ninh',
      'Sun World Hạ Long',
      'Bãi Cháy',
    ],
  },
  {
    name: 'Huế',
    aliases: ['hue', 'thua thien hue'],
    spots: [
      'Đại Nội Huế',
      'Chùa Thiên Mụ',
      'Lăng Khải Định',
      'Đồi Vọng Cảnh',
      'Nghe ca Huế trên sông Hương',
      'Chợ Đông Ba',
    ],
  },
  {
    name: 'Quy Nhơn',
    aliases: ['quy nhon', 'quynhon', 'binh dinh'],
    spots: [
      'Kỳ Co – Eo Gió',
      'Đảo Hòn Khô',
      'Ghềnh Ráng Tiên Sa',
      'Tháp Đôi',
      'Đồi cát Phương Mai',
      'Phố ẩm thực Ngô Văn Sở',
    ],
  },
];

function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/** Tìm danh sách điểm hot theo tên địa điểm người dùng chọn hoặc gõ */
export function getHotspotsForLocation(location: string): DestinationHotspots | null {
  const normalized = stripAccents(location);
  if (!normalized) return null;

  for (const dest of VIETNAM_HOTSPOTS) {
    const destNorm = stripAccents(dest.name);
    if (
      normalized.includes(destNorm) ||
      destNorm.includes(normalized) ||
      dest.aliases.some(
        (alias) => normalized.includes(alias) || alias.includes(normalized)
      )
    ) {
      return dest;
    }
  }
  return null;
}
