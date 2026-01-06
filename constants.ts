import { SetMenuItem, AddonItem, AlaCarteItem } from './types';

export const SET_MENU: SetMenuItem[] = [
  { id: 1, name: "1號餐 (麵線羹+脆皮炸雞)", price: 99, canSpicy: true, spicyCost: 6, desc: "麵線羹 + 脆皮炸雞" },
  { id: 2, name: "2號餐 (鮮脆雞腿堡+飲料)", price: 89, canSpicy: false, spicyCost: 0, desc: "鮮脆雞腿堡 + $20飲料" },
  { id: 3, name: "3號餐 (麵線羹+無骨雞塊)", price: 89, canSpicy: false, spicyCost: 0, desc: "麵線羹 + 無骨雞塊5入" },
  { id: 4, name: "4號餐 (五穀瘦肉粥+脆皮炸雞)", price: 99, canSpicy: false, spicyCost: 0, desc: "五穀瘦肉粥 + 脆皮炸雞" },
  { id: 5, name: "5號餐 (鮮脆雞腿堡+玉米濃湯)", price: 94, canSpicy: true, spicyCost: 0, desc: "鮮脆雞腿堡(可辣) + 玉米濃湯" },
  { id: 6, name: "6號餐 (扁食肉羹+鮮脆雞腿堡)", price: 105, canSpicy: true, spicyCost: 0, desc: "扁食肉羹 + 鮮脆雞腿堡(可辣)" },
  { id: 7, name: "7號餐 (烤醬雞堡+脆皮炸雞)", price: 102, canSpicy: true, spicyCost: 0, desc: "烤醬雞堡(可辣) + 脆皮炸雞" },
  { id: 8, name: "8號餐 (鮮脆雞腿堡+咖哩豬排堡)", price: 119, canSpicy: false, spicyCost: 0, desc: "鮮脆雞腿堡 + 咖哩豬排堡" },
  { id: 9, name: "9號餐 (赤肉麵線羹+鮮脆雞腿堡)", price: 109, canSpicy: false, spicyCost: 0, desc: "赤肉麵線羹 + 鮮脆雞腿堡" },
  { id: 10, name: "10號餐 (五穀瘦肉粥+鮮脆雞腿堡)", price: 109, canSpicy: false, spicyCost: 0, desc: "五穀瘦肉粥 + 鮮脆雞腿堡" },
  { id: 11, name: "11號餐 (赤肉麵線羹+黃金鮮酥雞)", price: 99, canSpicy: false, spicyCost: 0, desc: "赤肉麵線羹 + 黃金鮮酥雞" },
  { id: 12, name: "12號餐 (五穀瘦肉粥+黃金鮮酥雞)", price: 99, canSpicy: false, spicyCost: 0, desc: "五穀瘦肉粥 + 黃金鮮酥雞" },
  { id: 13, name: "13號餐 (五穀瘦肉粥+無骨雞塊)", price: 89, canSpicy: false, spicyCost: 0, desc: "五穀瘦肉粥 + 無骨雞塊5入" },
  { id: 14, name: "14號餐 (扁食肉羹+烤醬雞堡)", price: 97, canSpicy: false, spicyCost: 0, desc: "扁食肉羹 + 烤醬雞堡" },
];

export const ADDONS: AddonItem[] = [
  { id: 'sweet_potato', name: '地瓜薯條', price: 26 },
  { id: 'wave_fries', name: '義式紅醬波浪薯', price: 39 },
];

export const ALACARTE_MENU: AlaCarteItem[] = [
  { id: 'a1', name: '脆皮炸雞', price: 45 },
  { id: 'a2', name: '鮮脆雞腿堡', price: 59 },
  { id: 'a3', name: '麵線羹', price: 36 },
  { id: 'a4', name: '廣東粥', price: 36 },
  { id: 'a5', name: '五穀瘦肉粥', price: 36 },
  { id: 'a6', name: '玉米濃湯', price: 20 },
  { id: 'a7', name: '超長熱狗', price: 25 },
  { id: 'a8', name: '無骨雞塊(9入)', price: 45 },
  { id: 'a9', name: '米糕', price: 30 },
];