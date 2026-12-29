// Safety-net data spine. js/content/data.js (rich tables) is merged over this by content/index.js.
// Every reference the engine needs must survive even if the rich data file fails to load.

const H = {
  wheat: 'قمح', barley: 'شعير', radish: 'فجل', cotton: 'قطن', fava: 'فول', corn: 'ذرة',
  grape: 'عنب', potato: 'بطاطا', flax: 'كتان', chamomile: 'بابونج', fig: 'تين', sugarcane: 'قصب',
  tomato: 'طماطم', mushroom: 'فطر', coffee: 'بن', cacao: 'كاكاو', rice: 'أرز', berry: 'توت',
  olive: 'زيتون', mint: 'نعناع', date: 'تمر', saffron: 'زعفران', citrus: 'برتقال'
};

const TIER_VAL = [0, 7, 13, 24, 48, 96];

// crops: id, arabic, model, colour, tier, grow minutes, water every minutes, yield, kind
const CROP_DEFS = [
  ['wheat', 'stalk', 0xc9a227, 1, 3, null, [3, 4], 'annual'],
  ['barley', 'stalk', 0xd8b56b, 1, 4, 6, [3, 4], 'annual'],
  ['radish', 'bulb', 0xc8556b, 1, 5, 5, [2, 3], 'annual'],
  ['cotton', 'bush', 0xf2eee2, 2, 8, 7, [2, 3], 'annual'],
  ['fava', 'bush', 0x7fa05a, 2, 9, 8, [3, 4], 'annual'],
  ['corn', 'stalk', 0xecc94f, 2, 12, 9, [3, 4], 'annual'],
  ['grape', 'vine', 0x7b4b94, 3, 26, 12, [4, 6], 'tree'],
  ['potato', 'bulb', 0xb98b5e, 2, 11, 9, [3, 5], 'annual'],
  ['flax', 'stalk', 0x8fa9d8, 3, 15, 10, [3, 4], 'annual'],
  ['chamomile', 'flower', 0xf7e08a, 3, 13, 8, [3, 5], 'annual'],
  ['fig', 'tree', 0x8a5a44, 3, 34, 14, [3, 5], 'tree'],
  ['sugarcane', 'stalk', 0x9ec96a, 3, 20, 10, [4, 5], 'annual'],
  ['tomato', 'bush', 0xd6412f, 3, 16, 9, [3, 5], 'annual'],
  ['mushroom', 'mushroom', 0xc9a08a, 4, 18, null, [4, 6], 'annual'],
  ['coffee', 'tree', 0x6f4a34, 4, 44, 16, [3, 5], 'tree'],
  ['cacao', 'tree', 0x7a4f31, 4, 48, 16, [3, 5], 'tree'],
  ['rice', 'stalk', 0xa9c98f, 4, 30, 6, [4, 6], 'annual'],
  ['berry', 'bush', 0x9d3f6b, 4, 26, 12, [4, 6], 'tree'],
  ['olive', 'tree', 0x7f8f52, 4, 40, 15, [3, 5], 'tree'],
  ['mint', 'flower', 0x59b58a, 3, 14, 7, [4, 5], 'annual'],
  ['date', 'tree', 0xc07a3a, 5, 62, 18, [4, 6], 'tree'],
  ['saffron', 'flower', 0xd1543a, 5, 52, 11, [3, 4], 'annual'],
  ['citrus', 'tree', 0xe8963c, 5, 56, 17, [4, 6], 'tree']
];

const PLOT_OF_CROP = ['wheat', 'barley', 'radish', 'cotton', 'fava', 'corn', 'grape', 'potato', 'flax',
  'chamomile', 'fig', 'sugarcane', 'tomato', 'mushroom', 'coffee', 'cacao', 'rice', 'berry', 'olive',
  'mint', 'date', 'saffron', 'citrus'];

export const ITEMS = {};
export const CROPS = {};

function item(id, name, cat, icon, sell, tier, desc) {
  ITEMS[id] = { id, name, cat, icon, sell, tier, desc: desc || '' };
}

// base goods & materials
item('wood', 'حطب', 'material', '🪵', 6, 1, 'خشب من أشجار الغابة المقطوعة.');
item('log', 'جذع', 'material', '🪵', 14, 2, 'جذع ثقيل صالح للنشر.');
item('stone', 'حجر', 'material', '🪨', 5, 1, 'حجر بارد من تربة الغابة.');
item('herb', 'أعشاب', 'material', '🌿', 4, 1, 'أعشاب تُنظّف الأرض وتصلح للسماد.');
item('flour', 'طحين', 'material', '🌾', 14, 2, 'دقيق ناعم طُحن للتو.');
item('bran', 'نخالة', 'material', '🥣', 6, 1, 'بقية الطحن، كنز للعلف.');
item('hay', 'تبن', 'material', '🌾', 7, 1, 'سيقان مجففة تُطعم للحيوانات.');
item('feed_chicken', 'علف دجاج', 'feed', '🐔', 12, 1, 'خليط يحبّه الدجاج.');
item('feed_duck', 'علف بط', 'feed', '🦆', 14, 1, 'ذكرة ونخالة.');
item('feed_rabbit', 'علف أرنب', 'feed', '🐰', 15, 1, 'جزر وتبن مفروم.');
item('feed_goat', 'علف ماعز', 'feed', '🐐', 20, 1, 'أوراق وتبن.'),
  item('feed_sheep', 'علف خروف', 'feed', '🐑', 22, 1, 'كتان وتبن.');
item('feed_cow', 'علف بقر', 'feed', '🐄', 34, 1, 'علف دسم للحليب الغزير.');
item('feed_silk', 'ورق توت', 'feed', '🍃', 26, 1, 'ورق مخصّص لديدان الحرير.');
item('egg', 'بيض', 'produce', '🥚', 16, 2, 'بيض بلدي دافئ.');
item('milk', 'حليب', 'produce', '🥛', 26, 2, 'حليب طازج.');
item('wool', 'صوف', 'produce', '🧶', 28, 2, 'صوف كثيف.');
item('honey', 'عسل', 'produce', '🍯', 40, 3, 'عسل الغابة الداكن.');
item('silk', 'حرير', 'material', '🧵', 52, 3, 'خيوط حرير لامعة.');
item('dust', 'غبار جنيّ', 'material', '✨', 60, 4, 'غبار يتوهّج في الظلام.');
item('dough', 'عجينة', 'material', '🫓', 24, 2, 'عجينة خميرة جاهزة.');
item('bread', 'خبز', 'goods', '🍞', 44, 2, 'خبز التنور.');
item('cake', 'كيك', 'goods', '🍰', 78, 3, 'كيك بالعسل.');
item('plank', 'لوح خشب', 'material', '🟫', 22, 2, 'لوح مشذّب.');
item('chest', 'صندوق', 'goods', '🧰', 70, 3, 'صندوق خشب يوسّع المخزن.');
item('thread', 'خيط', 'material', '🧵', 18, 2, 'خيط مغزول.');
item('cloth', 'قماش', 'material', '🧺', 42, 3, 'قماش منسوج.');
item('rope', 'حبل', 'material', '🪢', 30, 2, 'حبل قوي من الكتان.');
item('garment', 'ثوب', 'goods', '🥻', 120, 4, 'ثوب مخيط بعناية.');
item('compost', 'سماد', 'material', '🟤', 16, 2, 'سماد يسرّع النمو.');
item('molasses', 'دبس', 'goods', '🫙', 56, 3, 'دبس غليظ حلو.');
item('juice', 'عصير', 'goods', '🧃', 40, 2, 'عصير بارد.');
item('vinegar', 'خل', 'goods', '🍶', 48, 3, 'خل من تخمير العصير.');
item('sugar', 'سكر', 'material', '🧂', 34, 3, 'سكر القصب.');
item('candy', 'حلوى', 'goods', '🍬', 92, 4, 'حلوى الغابة الملوّنة.');
item('roast_coffee', 'قهوة', 'goods', '☕', 96, 4, 'بن محمّص.')
  , item('cocoa_powder', 'كاكاو', 'material', '🟤', 52, 4, 'كاكاو مطحون.');
item('choco', 'شوكولاتة', 'goods', '🍫', 150, 5, 'ألواح شوكولاتة.');
item('dried', 'فواكه مجففة', 'goods', '🌰', 72, 3, 'فواكه جفّها الشمس.');
item('olive_oil', 'زيت زيتون', 'goods', '🫒', 88, 4, 'زيت معصور على البارد.');
item('butter', 'زبدة', 'goods', '🧈', 60, 3, 'زبدة ثرية.');
item('cheese', 'جبنة', 'goods', '🧀', 96, 4, 'جبنة معتّقة.');
item('perfume', 'عطر', 'goods', '🌸', 190, 5, 'عطر من زهور الغابة.');
item('carpet', 'سجادة', 'goods', '🧶', 140, 4, 'سجاد صوف منسوج.');
item('potion_mint', 'شراب النعناع', 'drink', '🍵', 30, 2, 'يُعيد 6 من الطاقة.');
item('potion_whisper', 'همسة الغابة', 'drink', '🧪', 120, 5, 'يُعيد 16 من الطاقة.');
item('heart_seed', 'بذرة القلب', 'relic', '💗', null, 5, 'نبض الغابة كلّه في بذرة واحدة.');

for (const c of PLOT_OF_CROP) {
  item(c + '_seed', 'بذور ' + H[c], 'seed', '🌱', null, 1, 'كيس بذور من غابة الهمسات.');
  if (!ITEMS[c]) item(c, H[c], 'produce', '🌿', TIER_VAL[0], 1, '');
}

// fill crop defaults (numbers refined by data.js)
const UNLOCK_PLOT = {};
PLOT_OF_CROP.forEach((id, i) => { UNLOCK_PLOT[id] = i === 0 ? 'start' : 'p' + String(Math.min(i, 23)).padStart(2, '0'); });
// wheat is the starter; p01..p22 carry barley..citrus in order
UNLOCK_PLOT.wheat = 'start';
for (let i = 1; i < PLOT_OF_CROP.length; i++) UNLOCK_PLOT[PLOT_OF_CROP[i]] = 'p' + String(i).padStart(2, '0');

for (const [id, model, color, tier, growMin, waterMin, yields, kind] of CROP_DEFS) {
  const g = growMin * 60000;
  const sell = TIER_VAL[tier];
  ITEMS[id] = { ...ITEMS[id], name: H[id], cat: 'produce', icon: { wheat: '🌾', barley: '🌾', radish: '🥕', cotton: '☁️', fava: '🫘', corn: '🌽', grape: '🍇', potato: '🥔', flax: '🌿', chamomile: '🌼', fig: '🫐', sugarcane: '🎋', tomato: '🍅', mushroom: '🍄', coffee: '🫘', cacao: '🫘', rice: '🍚', berry: '🍓', olive: '🫒', mint: '🍃', date: '🌴', saffron: '🌺', citrus: '🍊' }[id] || '🌿', sell, tier };
  CROPS[id] = {
    id, name: H[id], kind, model, color, tier,
    seedItem: id + '_seed', produceItem: id,
    seedCost: Math.max(8, Math.round(sell * (yields[0] + yields[1]) / 2 * 0.45)),
    seed: UNLOCK_PLOT[id] === 'start' ? 'start' : 'fromBag',
    stages: [0.16, 0.42, 0.72, 1].map(f => Math.round(g * f)),
    waterEvery: waterMin ? waterMin * 60000 : null,
    yields, xp: 2 + tier,
    unlock: UNLOCK_PLOT[id],
    tall: kind === 'tree' ? 1.5 : 0.7 + tier * 0.06
  };
}

export const ANIMALS = {
  chicken: { id: 'chicken', name: 'دجاجة', cost: 180, feedItem: 'feed_chicken', produceItem: 'egg', extraProduce: null, cycle: 5 * 60000, feedPerCycle: 1, xp: 3, unlock: { plots: 3, needs: ['barley'] }, model: 'chicken', size: 0.55 },
  duck: { id: 'duck', name: 'بطة', cost: 320, feedItem: 'feed_duck', produceItem: 'egg', extraProduce: null, cycle: 6 * 60000, feedPerCycle: 1, xp: 3, unlock: { plots: 6, needs: ['corn'] }, model: 'duck', size: 0.6 },
  rabbit: { id: 'rabbit', name: 'أرنب', cost: 420, feedItem: 'feed_rabbit', produceItem: 'wool', extraProduce: null, cycle: 8 * 60000, feedPerCycle: 1, xp: 4, unlock: { plots: 7, needs: ['radish'] }, model: 'rabbit', size: 0.5 },
  goat: { id: 'goat', name: 'عنزة', cost: 900, feedItem: 'feed_goat', produceItem: 'milk', extraProduce: null, cycle: 12 * 60000, feedPerCycle: 2, xp: 5, unlock: { plots: 9, needs: ['fava'] }, model: 'goat', size: 0.8 },
  sheep: { id: 'sheep', name: 'خروف', cost: 1200, feedItem: 'feed_sheep', produceItem: 'wool', extraProduce: null, cycle: 14 * 60000, feedPerCycle: 2, xp: 5, unlock: { plots: 11, needs: ['flax'] }, model: 'sheep', size: 0.85 },
  cow: { id: 'cow', name: 'بقرة', cost: 3200, feedItem: 'feed_cow', produceItem: 'milk', extraProduce: null, cycle: 20 * 60000, feedPerCycle: 3, xp: 7, unlock: { plots: 13, needs: ['maize_feed'] }, model: 'cow', size: 1.25 },
  beehive: { id: 'beehive', name: 'خلية نحل', cost: 1500, feedItem: null, produceItem: 'honey', extraProduce: null, cycle: 16 * 60000, feedPerCycle: 0, xp: 5, unlock: { plots: 9, needs: ['chamomile'] }, model: 'beehive', size: 0.7 },
  silkworm: { id: 'silkworm', name: 'دودة حرير', cost: 2200, feedItem: 'feed_silk', produceItem: 'silk', extraProduce: null, cycle: 18 * 60000, feedPerCycle: 2, xp: 6, unlock: { plots: 14, needs: ['mushroom'] }, model: 'silkworm', size: 0.45 },
  butterfly: { id: 'butterfly', name: 'فراشات الغابة', cost: 4000, feedItem: null, produceItem: 'dust', extraProduce: null, cycle: 22 * 60000, feedPerCycle: 0, xp: 8, unlock: { plots: 17, needs: ['berry'] }, model: 'butterfly', size: 0.4 }
};

function mach(id, name, model, tier, cost, slots, unlock, recipes) {
  return {
    id, name, model, tier, cost, slots, speedMult: 1, unlock, recipes,
    upgradeCost: [Math.round(cost * 0.8), Math.round(cost * 1.7), Math.round(cost * 3.4)]
  };
}
const R = (inp, out, min, xp) => ({ in: inp, out, ms: min * 60000, xp: xp || 4 });

export const MACHINES = {
  mill: mach('mill', 'طاحونة', 'mill', 1, 220, 4, 'crop:wheat', { wheat: { in: { wheat: 2 }, out: { flour: 1, bran: 1 }, ms: 90000, xp: 4 } }),
  oven: mach('oven', 'فرن تنور', 'oven', 2, 700, 3, 'crop:flour', { dough: R({ flour: 2 }, { dough: 1 }, 1.5, 5), bread: R({ dough: 1 }, { bread: 1 }, 3, 6), cake: R({ flour: 2, egg: 2, honey: 1 }, { cake: 1 }, 6, 9) }),
  feeder: mach('feeder', 'علّافة', 'mill', 1, 260, 4, 'plot:p03', {
    fc: R({ bran: 2, barley: 1 }, { feed_chicken: 2 }, 1.2, 4),
    fd: R({ corn: 1, bran: 1 }, { feed_duck: 2 }, 1.4, 4),
    fr: R({ radish: 1, hay: 2 }, { feed_rabbit: 2 }, 1.4, 4),
    fg: R({ hay: 2, fava: 1 }, { feed_goat: 2 }, 1.8, 5),
    fs: R({ flax: 1, hay: 2 }, { feed_sheep: 2 }, 2, 5),
    fb: R({ corn: 2, hay: 2, fava: 1 }, { feed_cow: 3 }, 3, 7),
    fw: R({ berry: 1, hay: 1 }, { feed_silk: 2 }, 2.2, 6)
  }),
  field: mach('field', 'حقل تبن', 'dryer', 1, 180, 4, 'plot:p02', { hay: R({ wheat: 1 }, { hay: 3 }, 1, 3) }),
  sawmill: mach('sawmill', 'منشرة', 'sawmill', 2, 640, 3, 'plot:p04', { planks: R({ log: 1 }, { plank: 3 }, 2.5, 6), planks2: R({ wood: 4 }, { plank: 2 }, 1.6, 4) }),
  carpenter: mach('carpenter', 'ورشة نجار', 'carpenter', 3, 1600, 2, 'machine:sawmill', { chest: R({ plank: 3, rope: 1 }, { chest: 1 }, 6, 10) }),
  spindle: mach('spindle', 'مغزل', 'spindle', 2, 480, 4, 'crop:cotton', { thread: R({ cotton: 2 }, { thread: 2 }, 2, 5), silk_thread: R({ silk: 1 }, { thread: 4 }, 3, 7) }),
  loom: mach('loom', 'نول', 'loom', 3, 1500, 2, 'machine:spindle', { cloth: R({ thread: 4 }, { cloth: 1 }, 5, 9), carpet: R({ wool: 4, thread: 2 }, { carpet: 1 }, 9, 12) }),
  sewing: mach('sewing', 'ماكينة خياطة', 'sewing', 4, 3400, 2, 'machine:loom', { garment: R({ cloth: 2, rope: 1 }, { garment: 1 }, 8, 13), silk_dress: R({ thread: 6, dust: 1 }, { garment: 2 }, 10, 15) }),
  composter: mach('composter', 'كومبوست', 'composter', 2, 380, 4, 'plot:p05', { compost: R({ herb: 3, water: 0 } , { compost: 2 }, 2, 5), compost2: R({ hay: 2, herb: 2 }, { compost: 3 }, 3, 6) }),
  press: mach('press', 'معصرة', 'press', 3, 1900, 2, 'crop:grape', { juice: R({ grape: 3 }, { juice: 2 }, 4, 8), oil: R({ olive: 4 }, { olive_oil: 2 }, 6, 10), sugar: R({ sugarcane: 3 }, { sugar: 2 }, 4, 8) }),
  juicer: mach('juicer', 'عصّارة', 'press', 3, 1400, 2, 'crop:tomato', { tom_juice: R({ tomato: 3 }, { juice: 3 }, 3, 7), cit_juice: R({ citrus: 2 }, { juice: 3 }, 3, 7) }),
  ferment: mach('ferment', 'خمّار', 'brewer', 4, 2800, 2, 'machine:press', { vinegar: R({ juice: 3 }, { vinegar: 2 }, 8, 12), molasses: R({ grape: 4 }, { molasses: 2 }, 7, 11) }),
  roaster: mach('roaster', 'محمصة', 'roaster', 4, 2600, 2, 'crop:coffee', { coffee_cup: R({ coffee: 3 }, { roast_coffee: 2 }, 6, 12), pmint: R({ mint: 3, sugar: 1 }, { potion_mint: 1 }, 4, 9) }),
  dryer: mach('dryer', 'مجفّف', 'dryer', 3, 1500, 3, 'plot:p10', { dried: R({ fig: 3 }, { dried: 2 }, 5, 8), dried2: R({ berry: 3 }, { dried: 2 }, 5, 8), dried3: R({ date: 3 }, { dried: 3 }, 6, 9) }),
  candy: mach('candy', 'مصنّع حلوى', 'candy', 4, 3200, 2, 'machine:press', { candy: R({ sugar: 2, berry: 2 }, { candy: 2 }, 7, 12), honey_cake: R({ honey: 2, sugar: 1 }, { candy: 3 }, 6, 11) }),
  herbal: mach('herbal', 'عطّارة', 'herbal', 4, 3600, 2, 'crop:chamomile', { potion: R({ chamomile: 3, honey: 1 }, { potion_mint: 2 }, 6, 12), whisper: R({ mint: 3, dust: 1, honey: 1 }, { potion_whisper: 1 }, 12, 16) }),
  cheese: mach('cheese', 'معمل أجبان', 'cheese', 4, 3000, 2, 'animal:cow', { butter: R({ milk: 3 }, { butter: 1 }, 6, 11), cheese: R({ milk: 4 }, { cheese: 2 }, 9, 13) }),
  choco: mach('choco', 'مصنّع شوكولاتة', 'choco', 5, 5200, 2, 'crop:cacao', { choco: R({ cacao: 3, sugar: 2 }, { choco: 2 }, 12, 16) }),
  perfume: mach('perfume', 'معمل عطور', 'perfume', 5, 6400, 2, 'machine:herbal', { perfume: R({ chamomile: 4, citrus: 2, honey: 1 }, { perfume: 1 }, 14, 18), perfume2: R({ saffron: 2, rose: 3, honey: 1 }, { perfume: 2 }, 16, 20) }),
  rope: mach('rope', 'حبال', 'spindle', 2, 520, 4, 'crop:flax', { rope: R({ flax: 2 }, { rope: 2 }, 2, 5) }),
  still: mach('still', 'قاطرة تقطير', 'brewer', 5, 7200, 2, 'plot:p20', { whisper2: R({ potion_whisper: 1, dust: 2 }, { potion_whisper: 3 }, 18, 22) })
};

const D = (id, name, kind, cost, bonus, unlock, desc) => ({ id, name, kind, cost, bonus, unlock, desc });
export const DECOR = {
  fence: D('fence', 'سياج خشب', 'fence', 18, {}, 'start', 'يحدّ حيواناتك ضمن مساحة مرتّبة.'),
  lamp: D('lamp', 'فانوس زيت', 'lamp', 90, { light: 3 }, 'start', 'يطرد ظلام الليل عن حقلك.'),
  flowerbed: D('flowerbed', 'حوض زهور', 'flowerbed', 140, { happy: 0.05 }, 'plot:p09', 'يزيد إنتاج الحيوانات القريبة.'),
  well: D('well', 'بئر', 'well', 420, { energyRegenMs: -6000 }, 'plot:p04', 'ماء قريب، راحة أسرع للعاملين.'),
  bench: D('bench', 'مقعد خشب', 'bench', 200, { energyRegenMs: -9000 }, 'plot:p06', 'استراحة قصيرة تجدد النفس.'),
  statue: D('statess', 'تمثال حارس', 'statue', 900, { xpGain: 0.06 }, 'plot:p10', 'حارس صامت يراقب مزرعتك.'),
  arc: D('arc', 'قوس ترحيب', 'arc', 320, { sellBonus: 0.02 }, 'plot:p02', 'بوابتك إلى الغابة.'),
  mushroomring: D('mushroomring', 'دائرة فطر', 'mushroomring', 500, { xpGain: 0.04, light: 2 }, 'plot:p13', 'دائرة قديمة يهمس فطرها ليلاً.'),
  birdhouse: D('birdhouse', 'بيت عصافير', 'birdhouse', 260, { happy: 0.08 }, 'plot:p07', 'زقزقة صباحية ترفع المزاج.'),
  windchime: D('windchime', 'جرس ريح', 'statue', 380, { energyRegenMs: -12000 }, 'plot:p15', 'رنّاته تُهدّئ الأعصاب.'),
  sign: D('sign', 'لوحة اسم المزرعة', 'arc', 240, { sellBonus: 0.03 }, 'plot:p03', 'اسمك مسمّر على مدخل الغابة.'),
  lanternpost: D('lanternpost', 'عمود فانوس', 'lamp', 460, { light: 5 }, 'plot:p14', 'ضوء ثابت لا ينطفئ.'),
  pond: D('pond', 'بركة صغيرة', 'well', 1200, { happy: 0.1, light: 2 }, 'plot:p16', 'صفصاف وضفادع وماء راكد دافئ.'),
  altar: D('altar', 'محراب الهمس', 'statue', 2600, { xpGain: 0.1 }, 'plot:p18', 'هنا تبدأ الحكاية، هنا تنتهي.')
};

export const PLOT_COST = {};
(function () {
  let c = 120;
  for (let i = 1; i <= 23; i++) {
    PLOT_COST['p' + String(i).padStart(2, '0')] = Math.round(c);
    let mult = 1.52;
    if (i === 6) mult = 1.9;
    if (i === 13) mult = 2.0;
    if (i === 20) mult = 1.8;
    c *= mult;
  }
  PLOT_COST.p00 = 0;
  PLOT_COST.br1 = 900;
  PLOT_COST.br2 = 26000;
  PLOT_COST.p23 = Math.round(PLOT_COST.p22 * 2.2);
})();

const RELIC_BY_PLOT = { p02: 'rel-1', p04: 'rel-2', p09: 'rel-3', p13: 'rel-4', p17: 'rel-5', p23: 'rel-6' };
export const PLOT_REWARD = { p00: { seed: 'wheat', lore: null, relic: null, gold: 0 } };
for (let i = 1; i <= 23; i++) {
  const pid = 'p' + String(i).padStart(2, '0');
  PLOT_REWARD[pid] = {
    seed: PLOT_OF_CROP[i] || null,
    lore: 'lore-' + String(i).padStart(2, '0'),
    relic: RELIC_BY_PLOT[pid] || null,
    gold: 0
  };
}
PLOT_REWARD.p23.seed = null;
PLOT_REWARD.p23.lore = 'lore-23';

export const ENERGY = { base: 20, perLevelsEvery: 5, perLevelGain: 1, regenMs: 120000, drinks: { potion_mint: 6, potion_whisper: 16 } };

export const SELL = { bulk: { 10: 1.04, 50: 1.09, 100: 1.15 }, priceWave: 0.08 };

export const XP = {
  actions: { till: 2, plant: 2, water: 1, harvest: 4, craft: 8, animalFeed: 3, animalCollect: 4, buy: 1, puzzle: 45, newPlot: 30, clear: 1 },
  levelTable: (() => { const a = []; let v = 0; for (let i = 1; i <= 40; i++) { v += Math.round(30 * Math.pow(i, 1.55)); a.push(v); } return a; })()
};

export const TOOLS = {
  till: { id: 'till', name: 'مجرفة حرث', cost: 0, unlock: 'start', action: 'till', energy: 2, desc: 'تقلب التراب ليصبح صالحاً للبذر.' },
  water: { id: 'water', name: 'دلّو ماء', cost: 0, unlock: 'start', action: 'water', energy: 1, desc: 'يسقي المحصول ليكبر.' },
  harvest: { id: 'harvest', name: 'منجل حصاد', cost: 0, unlock: 'start', action: 'harvest', energy: 2, desc: 'يقطف المحصول الناضج.' },
  axe: { id: 'axe', name: 'فأس', cost: 0, unlock: 'start', action: 'axe', energy: 4, desc: 'يقطع الجذوع والأشجار الميتة.' },
  weed: { id: 'weed', name: 'منجلة تنظيف', cost: 0, unlock: 'start', action: 'clean', energy: 2, desc: 'تزيل الأعشاب والحجارة.' }
};

export const CLEAR_COST = { weed: 2, rock: 3, stump: 4, log: 5 };

export const START = { gold: 300, ownedPlots: ['p00'], items: { wheat_seed: 6 } };

export const SHOP = { tabs: [{ id: 'seeds', name: 'بذور' }, { id: 'animals', name: 'حيوانات' }, { id: 'tools', name: 'أدوات' }, { id: 'decor', name: 'زينة' }, { id: 'build', name: 'بناء' }, { id: 'drinks', name: 'وصفات' }] };
