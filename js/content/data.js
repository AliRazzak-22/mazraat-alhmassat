// مزرعة الهمسات — جدول التوازن والمحتوى (بيانات فقط، بلا منطق)
// All keys ascii; all display text arabic. Plain integers unless noted.

export const ITEMS = {
  // ---------- بذور ----------
  wheat_seed: { id: 'wheat_seed', name: 'بذر قمح', cat: 'seed', icon: '🌾', sell: null, tier: 1, desc: 'سنابل الحقل الأول.' },
  barley_seed: { id: 'barley_seed', name: 'بذر شعير', cat: 'seed', icon: '🌾', sell: null, tier: 1, desc: 'يحب الطين البارد.' },
  radish_seed: { id: 'radish_seed', name: 'بذر فجل', cat: 'seed', icon: '🥬', sell: null, tier: 1, desc: 'سريع النمو قرمزي.' },
  cotton_seed: { id: 'cotton_seed', name: 'بذر قطن', cat: 'seed', icon: '☁️', sell: null, tier: 2, desc: 'لزهور بيضاء نفاسة.' },
  fava_seed: { id: 'fava_seed', name: 'بذر فول', cat: 'seed', icon: '🫘', sell: null, tier: 1, desc: 'يخصب الأرض وهو ينمو.' },
  corn_seed: { id: 'corn_seed', name: 'بذر ذرة', cat: 'seed', icon: '🌽', sell: null, tier: 1, desc: 'طويل القامة صبور.' },
  grape_seed: { id: 'grape_seed', name: 'شتل عنب', cat: 'seed', icon: '🍇', sell: null, tier: 2, desc: 'كرمة تحتاج تعريشة.' },
  potato_seed: { id: 'potato_seed', name: 'بذر بطاطا', cat: 'seed', icon: '🥔', sell: null, tier: 2, desc: 'كنزه تحت التراب.' },
  flax_seed: { id: 'flax_seed', name: 'بذر كتان', cat: 'seed', icon: '💠', sell: null, tier: 2, desc: 'ساق زرقاء تعطي الخيط.' },
  chamomile_seed: { id: 'chamomile_seed', name: 'بذر بابونج', cat: 'seed', icon: '🌼', sell: null, tier: 2, desc: 'زهر يهدّئ النفس.' },
  fig_seed: { id: 'fig_seed', name: 'فسيلة تين', cat: 'seed', icon: '🌴', sell: null, tier: 2, desc: 'ظل وحلاوة قديمة.' },
  cane_seed: { id: 'cane_seed', name: 'عقل قصب', cat: 'seed', icon: '🎋', sell: null, tier: 2, desc: 'سيقان حلوة طويلة.' },
  tomato_seed: { id: 'tomato_seed', name: 'بذر طماطم', cat: 'seed', icon: '🍅', sell: null, tier: 2, desc: 'حمراء تشتاق للشمس.' },
  mushroom_seed: { id: 'mushroom_seed', name: 'بذر فطر', cat: 'seed', icon: '🍄', sell: null, tier: 3, desc: 'ينمو في العتمة.' },
  coffee_seed: { id: 'coffee_seed', name: 'نواة بن', cat: 'seed', icon: '🫘', sell: null, tier: 3, desc: 'كرز أحمر قبل التحميص.' },
  cacao_seed: { id: 'cacao_seed', name: 'بذر كاكاو', cat: 'seed', icon: '🍫', sell: null, tier: 3, desc: 'ثمرة خشنة وقلب ذهبي.' },
  rice_seed: { id: 'rice_seed', name: 'بذر أرز', cat: 'seed', icon: '🍚', sell: null, tier: 3, desc: 'يحب الماء الراكد.' },
  berry_seed: { id: 'berry_seed', name: 'شتلة توت', cat: 'seed', icon: '🫐', sell: null, tier: 3, desc: 'شجيرة كريمة صغيرة.' },
  olive_seed: { id: 'olive_seed', name: 'فسيلة زيتون', cat: 'seed', icon: '🫒', sell: null, tier: 3, desc: 'شجرة مباركة بطيئة.' },
  mint_seed: { id: 'mint_seed', name: 'بذر نعناع', cat: 'seed', icon: '🌿', sell: null, tier: 3, desc: 'ينتشر كأنه همس.' },
  date_seed: { id: 'date_seed', name: 'نواة نخيل', cat: 'seed', icon: '🌴', sell: null, tier: 4, desc: 'ملكة الواحة.' },
  saffron_seed: { id: 'saffron_seed', name: 'بصل زعفران', cat: 'seed', icon: '🌸', sell: null, tier: 4, desc: 'ثلاث مياسم لكل زهرة.' },
  citrus_seed: { id: 'citrus_seed', name: 'شتلة برتقال', cat: 'seed', icon: '🍊', sell: null, tier: 4, desc: 'عطر بساتين الجنوب.' },

  // ---------- محاصيل (منتج) ----------
  wheat: { id: 'wheat', name: 'قمح', cat: 'produce', icon: '🌾', sell: 6, tier: 1, desc: 'حبة الأساس في المزرعة.' },
  barley: { id: 'barley', name: 'شعير', cat: 'produce', icon: '🌾', sell: 7, tier: 1, desc: 'علف الدجاج والخبز الخشن.' },
  radish: { id: 'radish', name: 'فجل', cat: 'produce', icon: '🥬', sell: 9, tier: 1, desc: 'قرمشة الفجر الأولى.' },
  cotton: { id: 'cotton', name: 'قطن', cat: 'produce', icon: '☁️', sell: 16, tier: 2, desc: 'لباس ناعم قبل الغزل.' },
  fava: { id: 'fava', name: 'فول', cat: 'produce', icon: '🫘', sell: 10, tier: 1, desc: 'بروتين الفلاح الفقير.' },
  corn: { id: 'corn', name: 'ذرة', cat: 'produce', icon: '🌽', sell: 12, tier: 1, desc: 'أكواز صفراء دسمة.' },
  grape: { id: 'grape', name: 'عنب', cat: 'produce', icon: '🍇', sell: 24, tier: 2, desc: 'قطفات متكررة كل موسم.' },
  potato: { id: 'potato', name: 'بطاطا', cat: 'produce', icon: '🥔', sell: 11, tier: 2, desc: 'غزيرة وكثيفة.' },
  flax: { id: 'flax', name: 'كتان', cat: 'produce', icon: '💠', sell: 15, tier: 2, desc: 'ألياف قوية للثياب.' },
  chamomile: { id: 'chamomile', name: 'بابونج', cat: 'produce', icon: '🌼', sell: 18, tier: 2, desc: 'زهور للشراب والعطر.' },
  fig: { id: 'fig', name: 'تين', cat: 'produce', icon: '🌴', sell: 30, tier: 2, desc: 'ثمرة العسل الأسود.' },
  cane: { id: 'cane', name: 'قصب', cat: 'produce', icon: '🎋', sell: 14, tier: 2, desc: 'عصير حلو للسكر.' },
  tomato: { id: 'tomato', name: 'طماطم', cat: 'produce', icon: '🍅', sell: 20, tier: 2, desc: 'أساس الصلصات.' },
  mushroom: { id: 'mushroom', name: 'فطر', cat: 'produce', icon: '🍄', sell: 45, tier: 3, desc: 'غالي وثمين الظل.' },
  coffee_bean: { id: 'coffee_bean', name: 'حب بن أخضر', cat: 'produce', icon: '🫘', sell: 40, tier: 3, desc: 'قبل التحميص لا رائحة.' },
  cacao: { id: 'cacao', name: 'كاكاو', cat: 'produce', icon: '🍫', sell: 48, tier: 3, desc: 'لوز مرّ يستحق السكر.' },
  paddy: { id: 'paddy', name: 'أرز شعير', cat: 'produce', icon: '🌾', sell: 13, tier: 3, desc: 'سنابل مغمورة بالماء.' },
  berry: { id: 'berry', name: 'توت', cat: 'produce', icon: '🫐', sell: 34, tier: 3, desc: 'حبّ الفراش وحبّ النحل.' },
  olive: { id: 'olive', name: 'زيتون', cat: 'produce', icon: '🫒', sell: 22, tier: 3, desc: 'ثمرتها زيت المائدة.' },
  mint: { id: 'mint', name: 'نعناع', cat: 'produce', icon: '🌿', sell: 16, tier: 3, desc: 'ينتشر ويعود أبدا.' },
  date: { id: 'date', name: 'تمر', cat: 'produce', icon: '🌴', sell: 32, tier: 4, desc: 'قوت أهل الصحراء.' },
  saffron: { id: 'saffron', name: 'زعفران', cat: 'produce', icon: '🌸', sell: 95, tier: 4, desc: 'أغلى مياسم الأرض.' },
  citrus: { id: 'citrus', name: 'برتقال', cat: 'produce', icon: '🍊', sell: 26, tier: 4, desc: 'عصير وقشور نافعة.' },

  // ---------- منتجات حيوانية ----------
  egg: { id: 'egg', name: 'بيض', cat: 'produce', icon: '🥚', sell: 12, tier: 2, desc: 'دفء الفجر في الكف.' },
  milk: { id: 'milk', name: 'حليب', cat: 'produce', icon: '🥛', sell: 22, tier: 3, desc: 'من البقرة الودود.' },
  milk_goat: { id: 'milk_goat', name: 'حليب ماعز', cat: 'produce', icon: '🐐', sell: 28, tier: 3, desc: 'دسم يصير جبنة فاخرة.' },
  honey: { id: 'honey', name: 'عسل', cat: 'produce', icon: '🍯', sell: 30, tier: 3, desc: 'من رحيق البابونج.' },
  wool: { id: 'wool', name: 'صوف', cat: 'produce', icon: '🐑', sell: 26, tier: 3, desc: 'كنزة الشتاء القادمة.' },
  down: { id: 'down', name: 'زغب', cat: 'produce', icon: '🪶', sell: 18, tier: 2, desc: 'أخف ما تعطي البطّة.' },
  fluff: { id: 'fluff', name: 'وبر أرنب', cat: 'produce', icon: '🐇', sell: 16, tier: 2, desc: 'ناعم كغيمة صغيرة.' },
  silk: { id: 'silk', name: 'شرنقة حرير', cat: 'produce', icon: '🧵', sell: 60, tier: 4, desc: 'خيط واحد لا ينقطع.' },
  pollen: { id: 'pollen', name: 'لقاح', cat: 'produce', icon: '✨', sell: 40, tier: 4, desc: 'ذهب الفراشات الناعم.' },
  feather: { id: 'feather', name: 'ريش', cat: 'material', icon: '🪶', sell: 8, tier: 1, desc: 'للقلم وللوسادة.' },
  manure: { id: 'manure', name: 'سماد بلدي', cat: 'material', icon: '💩', sell: 6, tier: 1, desc: 'ذهب المزرعة الحقيقي.' },
  wing_dust: { id: 'wing_dust', name: 'غبار الجناح', cat: 'luxury', icon: '🦋', sell: 120, tier: 5, desc: 'يلمع تحت القمر.' },

  // ---------- مخلفات الأرض ----------
  weed: { id: 'weed', name: 'أعشاب', cat: 'misc', icon: '🌱', sell: 4, tier: 1, desc: 'تنظيف المخطوط أول الواجبات.' },
  stump: { id: 'stump', name: 'كعيب', cat: 'misc', icon: '🪵', sell: 16, tier: 1, desc: 'جذر قديم يحتاج فأسا.' },
  rock: { id: 'rock', name: 'حجر', cat: 'misc', icon: '🪨', sell: 3, tier: 1, desc: 'ثقيل لكنه يبني.' },
  log: { id: 'log', name: 'جذع', cat: 'material', icon: '🪵', sell: 10, tier: 2, desc: 'خشب للتقطيع والنشر.' },

  // ---------- مواد مصنعة ----------
  bran: { id: 'bran', name: 'نخالة', cat: 'material', icon: '🥣', sell: 3, tier: 1, desc: 'بقية الطحن الجيدة للعلف.' },
  straw: { id: 'straw', name: 'تبن', cat: 'material', icon: '🌾', sell: 3, tier: 1, desc: 'فرش للدواجن وحبال للأكياس.' },
  flour: { id: 'flour', name: 'دقيق', cat: 'material', icon: '🥡', sell: 14, tier: 1, desc: 'ناعم الطحينة البيضاء.' },
  rice: { id: 'rice', name: 'أرز', cat: 'material', icon: '🍚', sell: 26, tier: 3, desc: 'حبات صافية بعد الصقل.' },
  starch: { id: 'starch', name: 'نشا', cat: 'material', icon: '⚪', sell: 24, tier: 2, desc: 'من البطاطا، للحلوى والنسج.' },
  thread: { id: 'thread', name: 'خيط', cat: 'material', icon: '🧵', sell: 40, tier: 2, desc: 'ولادة القماش الأولى.' },
  yarn: { id: 'yarn', name: 'غزل صوف', cat: 'material', icon: '🧶', sell: 44, tier: 3, desc: 'كورات دافئة.' },
  silk_thread: { id: 'silk_thread', name: 'خيط حرير', cat: 'material', icon: '🪡', sell: 100, tier: 4, desc: 'يلمع كلما تحرّك.' },
  cloth: { id: 'cloth', name: 'قماش قطني', cat: 'material', icon: '🧺', sell: 110, tier: 3, desc: 'متر بعد متر صبر.' },
  linen: { id: 'linen', name: 'كتّان', cat: 'material', icon: '🤍', sell: 58, tier: 2, desc: 'قماش بارد للتنفّس.' },
  felt: { id: 'felt', name: 'لبّاد', cat: 'material', icon: '🩶', sell: 78, tier: 3, desc: 'صوف مضغوط يمنع البرد.' },
  silk_cloth: { id: 'silk_cloth', name: 'ديباج', cat: 'material', icon: '💛', sell: 210, tier: 4, desc: 'قماش الملوك الخفيف.' },
  plank: { id: 'plank', name: 'لوح خشب', cat: 'material', icon: '🟫', sell: 20, tier: 2, desc: 'بعد المنشرة يصير بناء.' },
  crate: { id: 'crate', name: 'صندوق', cat: 'material', icon: '📦', sell: 48, tier: 2, desc: 'يحفظ الغلّة من الأذى.' },
  compost: { id: 'compost', name: 'كمبوست', cat: 'material', icon: '🟤', sell: 10, tier: 1, desc: 'دورة الأرض البطيئة.' },
  fertilizer: { id: 'fertilizer', name: 'سماد محسّن', cat: 'material', icon: '💚', sell: 42, tier: 2, desc: 'شراب الأرض المركز.' },
  pomace: { id: 'pomace', name: 'ثفل زيتون', cat: 'material', icon: '🟣', sell: 12, tier: 3, desc: 'بعد العصر يبقى نافعا.' },
  bagasse: { id: 'bagasse', name: 'تفل قصب', cat: 'material', icon: '🎍', sell: 8, tier: 2, desc: 'ألياف القصب المهملة.' },
  syrup: { id: 'syrup', name: 'دبس قصب', cat: 'material', icon: '🍶', sell: 52, tier: 2, desc: 'عصير كثيف أسود حلو.' },
  sugar: { id: 'sugar', name: 'سكر', cat: 'material', icon: '🧂', sell: 56, tier: 2, desc: 'بلّورات الحلوى الأولى.' },
  leaven: { id: 'leaven', name: 'خميرة', cat: 'material', icon: '🫧', sell: 32, tier: 2, desc: 'تُحيي العجين وترفعه.' },
  whey: { id: 'whey', name: 'شرش', cat: 'material', icon: '🥛', sell: 12, tier: 3, desc: 'بقية الأجبان الحمضية.' },
  wax: { id: 'wax', name: 'شمع', cat: 'material', icon: '🕯️', sell: 24, tier: 3, desc: 'من أقراص النحل.' },
  feed_grain: { id: 'feed_grain', name: 'علف حبيبي', cat: 'feed', icon: '🥣', sell: 8, tier: 1, desc: 'شعير ونخالة للدجاج والبط.' },
  feed_total: { id: 'feed_total', name: 'علف كامل', cat: 'feed', icon: '🌽', sell: 14, tier: 2, desc: 'ذرة وتبن للبقر.' },
  feed_herb: { id: 'feed_herb', name: 'علف أعشاب', cat: 'feed', icon: '🌿', sell: 11, tier: 2, desc: 'فجل وتبن للأرانب.' },
  feed_hay: { id: 'feed_hay', name: 'تبن محسّن', cat: 'feed', icon: '🌾', sell: 16, tier: 2, desc: 'فول وتبن للماعز والضأن.' },
  feed_bloom: { id: 'feed_bloom', name: 'شراب الزهور', cat: 'feed', icon: '🍯', sell: 18, tier: 3, desc: 'بابونج ونخالة للنحل والفراش.' },
  feed_leaf: { id: 'feed_leaf', name: 'ورق التوت البديل', cat: 'feed', icon: '🍄', sell: 34, tier: 3, desc: 'فطر وكتان يغنيان عن ورق التوت.' },
  millstone: { id: 'millstone', name: 'رحى', cat: 'tool', icon: '⚙️', sell: 96, tier: 2, desc: 'حجر يطحن أحلام الفلاح.' },
  loom_frame: { id: 'loom_frame', name: 'هيكل نول', cat: 'tool', icon: '🪜', sell: 150, tier: 2, desc: 'خشب مشدود ينتظر الخيط.' },

  // ---------- سلع نهائية ----------
  bread: { id: 'bread', name: 'خبز', cat: 'goods', icon: '🍞', sell: 44, tier: 1, desc: 'أطيب رائحة في القرية.' },
  pastry: { id: 'pastry', name: 'فطيرة تمر', cat: 'goods', icon: '🥐', sell: 110, tier: 3, desc: 'مقرمش من الداخل ذهبي.' },
  pudding: { id: 'pudding', name: 'مهلبية الأرز', cat: 'goods', icon: '🍮', sell: 82, tier: 3, desc: 'حلوى باردة للضيوف.' },
  cookie: { id: 'cookie', name: 'كعك', cat: 'goods', icon: '🍪', sell: 52, tier: 2, desc: 'للقهوة ولكل تعب.' },
  cake: { id: 'cake', name: 'كيكة العسل', cat: 'goods', icon: '🎂', sell: 145, tier: 2, desc: 'تعيد الطاقة والبهجة.' },
  jam: { id: 'jam', name: 'مربّى', cat: 'goods', icon: '🫙', sell: 122, tier: 3, desc: 'صيف محفوظ في جرّة.' },
  candy: { id: 'candy', name: 'حلوى التوت', cat: 'goods', icon: '🍬', sell: 155, tier: 3, desc: 'قطع لامعة كالحصى.' },
  chips: { id: 'chips', name: 'رقائق فجل', cat: 'goods', icon: '🥗', sell: 24, tier: 1, desc: 'قرمشة رخيصة سريعة.' },
  sauce: { id: 'sauce', name: 'صلصة طماطم', cat: 'goods', icon: '🥫', sell: 68, tier: 2, desc: 'قلب المطبخ الأحمر.' },
  juice: { id: 'juice', name: 'عصير برتقال', cat: 'drink', icon: '🧃', sell: 66, tier: 2, desc: 'طازج بلا سكر مضاف.' },
  smoothie: { id: 'smoothie', name: 'سموذي التوت', cat: 'drink', icon: '🥤', sell: 110, tier: 3, desc: 'كثيف ومنعش معا.' },
  verjus: { id: 'verjus', name: 'حصرم', cat: 'goods', icon: '🍾', sell: 120, tier: 3, desc: 'حموضة العنب الأخضر.' },
  vinegar: { id: 'vinegar', name: 'خل', cat: 'goods', icon: '🍶', sell: 92, tier: 3, desc: 'صبّر الشراب فصار خلا.' },
  yogurt: { id: 'yogurt', name: 'لبن', cat: 'goods', icon: '🥛', sell: 84, tier: 3, desc: 'ثخين ومبرّد.' },
  cheese: { id: 'cheese', name: 'جبنة بقري', cat: 'goods', icon: '🧀', sell: 92, tier: 3, desc: 'أقراص تصبر على التخزين.' },
  cheese_goat: { id: 'cheese_goat', name: 'جبنة ماعز', cat: 'goods', icon: '🧀', sell: 76, tier: 3, desc: 'طرية مالحة لذيذة.' },
  ricotta: { id: 'ricotta', name: 'جبنة شرش', cat: 'goods', icon: '🥣', sell: 72, tier: 3, desc: 'من بقايا الجبن نعمة.' },
  oil: { id: 'oil', name: 'زيت زيتون', cat: 'goods', icon: '🫗', sell: 100, tier: 3, desc: 'ذهب أخضر للمائدة.' },
  oil_flax: { id: 'oil_flax', name: 'زيت بذر الكتان', cat: 'goods', icon: '🫗', sell: 150, tier: 3, desc: 'يصلح الخشب والبشرة.' },
  roast_coffee: { id: 'roast_coffee', name: 'بن محمّص', cat: 'goods', icon: '☕', sell: 105, tier: 3, desc: 'رائحة اليقظة الأولى.' },
  espresso: { id: 'espresso', name: 'قهوة مركّزة', cat: 'drink', icon: '☕', sell: 170, tier: 3, desc: 'رشفة تشدّ الهمّة.' },
  cacao_nib: { id: 'cacao_nib', name: 'كسر كاكاو', cat: 'goods', icon: '🟤', sell: 110, tier: 3, desc: 'حبيبات محمّصة قبل الحلوى.' },
  choco_bar: { id: 'choco_bar', name: 'لوح شوكولاتة', cat: 'goods', icon: '🍫', sell: 260, tier: 4, desc: 'يدون أمام العينين.' },
  truffle: { id: 'truffle', name: 'ترفّل بالقهوة', cat: 'goods', icon: '🍬', sell: 400, tier: 4, desc: 'قطع تذوب قبل أن تُبيع.' },
  dried_chamomile: { id: 'dried_chamomile', name: 'بابونج مجفف', cat: 'material', icon: '🌾', sell: 44, tier: 2, desc: 'يحفظ مفعوله شهورا.' },
  dried_mint: { id: 'dried_mint', name: 'نعناع مجفف', cat: 'material', icon: '🍃', sell: 40, tier: 3, desc: 'للشراب وللطعام.' },
  dried_tomato: { id: 'dried_tomato', name: 'طماطم شمسية', cat: 'goods', icon: '🍅', sell: 46, tier: 2, desc: 'نكهة مركّزة بالشمس.' },
  dried_berry: { id: 'dried_berry', name: 'توت مجفف', cat: 'goods', icon: '🫐', sell: 88, tier: 3, desc: 'حبات جلدية حلوة.' },
  dried_fig: { id: 'dried_fig', name: 'تين مجفف', cat: 'goods', icon: '🟤', sell: 76, tier: 3, desc: 'قمرات بنية ممتلئة.' },
  dried_date: { id: 'dried_date', name: 'تمر مجفف', cat: 'goods', icon: '🌰', sell: 82, tier: 4, desc: 'يدوم طوال العام.' },
  peel: { id: 'peel', name: 'قشر برتقال', cat: 'material', icon: '🍊', sell: 66, tier: 3, desc: 'عطر يمنع الهدر.' },
  dry_mushroom: { id: 'dry_mushroom', name: 'فطر مجفف', cat: 'goods', icon: '🍄', sell: 115, tier: 3, desc: 'أثمن من الطري.' },
  malt: { id: 'malt', name: 'شعير محمّص', cat: 'material', icon: '🟠', sell: 30, tier: 2, desc: 'أساس الخل الثقيل.' },
  garment: { id: 'garment', name: 'ثوب قطني', cat: 'goods', icon: '🥻', sell: 480, tier: 4, desc: 'خياطة تدرّ دفئا.' },
  sack: { id: 'sack', name: 'كيس قماشي', cat: 'goods', icon: '👝', sell: 98, tier: 2, desc: 'يحمل الغلّة إلى السوق.' },
  quilt: { id: 'quilt', name: 'لحاف مبطّن', cat: 'goods', icon: '🛌', sell: 560, tier: 4, desc: 'طبقات من الوبر والدفء.' },
  rug: { id: 'rug', name: 'سجادة صوف', cat: 'luxury', icon: '🟥', sell: 380, tier: 4, desc: 'عقد صغيرة تصنع بيتا.' },
  tapestry: { id: 'tapestry', name: 'معلّقة حرير', cat: 'luxury', icon: '🖼️', sell: 720, tier: 5, desc: 'حكاية منسوجة على الجدار.' },
  incense: { id: 'incense', name: 'بخور', cat: 'luxury', icon: '🪔', sell: 200, tier: 4, desc: 'دخان يملأ المكان سكينة.' },
  balm: { id: 'balm', name: 'مرهم الأعشاب', cat: 'goods', icon: '🧴', sell: 210, tier: 4, desc: 'يشفي يدين خشناء.' },
  tonic: { id: 'tonic', name: 'منشّط الزعفران', cat: 'goods', icon: '🧪', sell: 145, tier: 4, desc: 'جرعة ذهبية للنفس.' },
  potion_calm: { id: 'potion_calm', name: 'شراب البابونج', cat: 'drink', icon: '🫖', sell: 190, tier: 3, desc: 'يهدّئ ويبدد التعب.' },
  tea_mint: { id: 'tea_mint', name: 'شاي بالنعناع', cat: 'drink', icon: '🍵', sell: 72, tier: 2, desc: 'كوب يفتح النهار.' },
  whisper: { id: 'whisper', name: 'همسة الغابة', cat: 'drink', icon: '🔮', sell: 1500, tier: 5, desc: 'قطرة تُنسي الجسد تعب السنين.' },
  attar: { id: 'attar', name: 'عطر الزعفران', cat: 'luxury', icon: '🌼', sell: 520, tier: 4, desc: 'زجاجة تحمل ريح الحقل.' },
  perfume_floral: { id: 'perfume_floral', name: 'عطر الزهر', cat: 'luxury', icon: '🌸', sell: 330, tier: 4, desc: 'بابونج وقشر وزهر الليل.' },

  // ---------- تذكار ----------
  'rel-1': { id: 'rel-1', name: 'فانوس الهمس', cat: 'relic', icon: '🏮', sell: 300, tier: 2, desc: 'ضوء يفتح باب الفطر.' },
  'rel-2': { id: 'rel-2', name: 'مفتاح طيني', cat: 'relic', icon: '🗝️', sell: 520, tier: 3, desc: 'مفتاح ثقيل بلا باب معروف.' },
  'rel-3': { id: 'rel-3', name: 'خرزة بابونج', cat: 'relic', icon: '📿', sell: 760, tier: 3, desc: 'تهمس عند الهدوء.' },
  'rel-4': { id: 'rel-4', name: 'جرّة العتمة', cat: 'relic', icon: '⚱️', sell: 1100, tier: 4, desc: 'تحفظ بذورا لا تُرى.' },
  'rel-5': { id: 'rel-5', name: 'جناح محفوظ', cat: 'relic', icon: '🦋', sell: 1600, tier: 4, desc: 'جناح لم يطير قط.' },
  'rel-6': { id: 'rel-6', name: 'قلب المزرعة', cat: 'relic', icon: '💗', sell: 4200, tier: 5, desc: 'بذر الهمسة الأخيرة.' },
};

export const CROPS = {
  wheat: { id: 'wheat', name: 'قمح', kind: 'annual', seedItem: 'wheat_seed', produceItem: 'wheat', seedCost: 8, seed: 'buy', stages: [40000, 80000, 135000, 190000], waterEvery: 60000, yields: [2, 4], xp: 2, unlock: 'start', color: '#d9b95c', model: 'stalk', tall: 0.8 },
  barley: { id: 'barley', name: 'شعير', kind: 'annual', seedItem: 'barley_seed', produceItem: 'barley', seedCost: 10, seed: 'fromBag', stages: [50000, 100000, 160000, 230000], waterEvery: 70000, yields: [2, 4], xp: 2, unlock: 'plot:p01', color: '#c8a94f', model: 'stalk', tall: 0.9 },
  radish: { id: 'radish', name: 'فجل', kind: 'annual', seedItem: 'radish_seed', produceItem: 'radish', seedCost: 10, seed: 'fromBag', stages: [30000, 60000, 90000, 120000], waterEvery: 45000, yields: [2, 3], xp: 2, unlock: 'plot:p02', color: '#d94f6a', model: 'bulb', tall: 0.5 },
  cotton: { id: 'cotton', name: 'قطن', kind: 'annual', seedItem: 'cotton_seed', produceItem: 'cotton', seedCost: 22, seed: 'fromBag', stages: [90000, 180000, 300000, 420000], waterEvery: 90000, yields: [2, 4], xp: 3, unlock: 'plot:p03', color: '#eef1f3', model: 'bush', tall: 0.9 },
  fava: { id: 'fava', name: 'فول', kind: 'annual', seedItem: 'fava_seed', produceItem: 'fava', seedCost: 18, seed: 'fromBag', stages: [70000, 140000, 230000, 320000], waterEvery: 80000, yields: [3, 5], xp: 2, unlock: 'plot:p04', color: '#6f9b57', model: 'bush', tall: 0.85 },
  corn: { id: 'corn', name: 'ذرة', kind: 'annual', seedItem: 'corn_seed', produceItem: 'corn', seedCost: 16, seed: 'fromBag', stages: [120000, 240000, 390000, 540000], waterEvery: 110000, yields: [2, 4], xp: 3, unlock: 'plot:p05', color: '#e8c341', model: 'stalk', tall: 1.5 },
  grape: { id: 'grape', name: 'عنب', kind: 'tree', seedItem: 'grape_seed', produceItem: 'grape', seedCost: 52, seed: 'fromBag', stages: [200000, 420000, 700000, 1000000], waterEvery: null, yields: [3, 5], xp: 4, unlock: 'plot:p06', color: '#7b3f9d', model: 'vine', tall: 1.2 },
  potato: { id: 'potato', name: 'بطاطا', kind: 'annual', seedItem: 'potato_seed', produceItem: 'potato', seedCost: 25, seed: 'fromBag', stages: [140000, 280000, 450000, 620000], waterEvery: 120000, yields: [4, 6], xp: 3, unlock: 'plot:p07', color: '#b98d5e', model: 'bulb', tall: 0.6 },
  flax: { id: 'flax', name: 'كتان', kind: 'annual', seedItem: 'flax_seed', produceItem: 'flax', seedCost: 20, seed: 'fromBag', stages: [150000, 300000, 480000, 660000], waterEvery: 100000, yields: [2, 4], xp: 3, unlock: 'plot:p08', color: '#5b7fc4', model: 'stalk', tall: 1.0 },
  chamomile: { id: 'chamomile', name: 'بابونج', kind: 'annual', seedItem: 'chamomile_seed', produceItem: 'chamomile', seedCost: 25, seed: 'fromBag', stages: [170000, 330000, 520000, 700000], waterEvery: 120000, yields: [2, 4], xp: 3, unlock: 'plot:p09', color: '#f0e3a1', model: 'flower', tall: 0.6 },
  fig: { id: 'fig', name: 'تين', kind: 'tree', seedItem: 'fig_seed', produceItem: 'fig', seedCost: 65, seed: 'fromBag', stages: [400000, 850000, 1400000, 2000000], waterEvery: null, yields: [2, 4], xp: 5, unlock: 'plot:p10', color: '#5c3a5e', model: 'tree', tall: 1.3 },
  sugarcane: { id: 'sugarcane', name: 'قصب', kind: 'annual', seedItem: 'cane_seed', produceItem: 'cane', seedCost: 25, seed: 'fromBag', stages: [200000, 400000, 620000, 840000], waterEvery: 150000, yields: [3, 5], xp: 4, unlock: 'plot:p11', color: '#8fb25a', model: 'stalk', tall: 1.6 },
  tomato: { id: 'tomato', name: 'طماطم', kind: 'annual', seedItem: 'tomato_seed', produceItem: 'tomato', seedCost: 36, seed: 'fromBag', stages: [220000, 440000, 680000, 920000], waterEvery: 130000, yields: [3, 5], xp: 4, unlock: 'plot:p12', color: '#d8452f', model: 'bush', tall: 0.9 },
  mushroom: { id: 'mushroom', name: 'فطر', kind: 'annual', seedItem: 'mushroom_seed', produceItem: 'mushroom', seedCost: 61, seed: 'fromBag', stages: [300000, 600000, 900000, 1200000], waterEvery: 100000, yields: [2, 4], xp: 4, unlock: 'plot:p13', color: '#c7a98f', model: 'mushroom', tall: 0.5 },
  coffee: { id: 'coffee', name: 'بن', kind: 'tree', seedItem: 'coffee_seed', produceItem: 'coffee_bean', seedCost: 80, seed: 'fromBag', stages: [500000, 1050000, 1750000, 2400000], waterEvery: null, yields: [2, 4], xp: 5, unlock: 'plot:p14', color: '#8d4b3a', model: 'tree', tall: 1.25 },
  cacao: { id: 'cacao', name: 'كاكاو', kind: 'tree', seedItem: 'cacao_seed', produceItem: 'cacao', seedCost: 96, seed: 'fromBag', stages: [600000, 1300000, 2100000, 2900000], waterEvery: null, yields: [2, 4], xp: 6, unlock: 'plot:p15', color: '#a9683c', model: 'tree', tall: 1.4 },
  rice: { id: 'rice', name: 'أرز', kind: 'annual', seedItem: 'rice_seed', produceItem: 'paddy', seedCost: 35, seed: 'fromBag', stages: [400000, 800000, 1250000, 1700000], waterEvery: 60000, yields: [5, 7], xp: 5, unlock: 'plot:p16', color: '#cfd8a4', model: 'stalk', tall: 1.1 },
  berry: { id: 'berry', name: 'توت', kind: 'tree', seedItem: 'berry_seed', produceItem: 'berry', seedCost: 80, seed: 'fromBag', stages: [350000, 750000, 1300000, 1900000], waterEvery: null, yields: [3, 5], xp: 5, unlock: 'plot:p17', color: '#8e2f5c', model: 'bush', tall: 1.0 },
  olive: { id: 'olive', name: 'زيتون', kind: 'tree', seedItem: 'olive_seed', produceItem: 'olive', seedCost: 60, seed: 'fromBag', stages: [500000, 1100000, 1900000, 2700000], waterEvery: null, yields: [3, 5], xp: 6, unlock: 'plot:p18', color: '#7d8b5c', model: 'tree', tall: 1.35 },
  mint: { id: 'mint', name: 'نعناع', kind: 'annual', seedItem: 'mint_seed', produceItem: 'mint', seedCost: 36, seed: 'fromBag', stages: [300000, 620000, 980000, 1350000], waterEvery: 90000, yields: [4, 6], xp: 4, unlock: 'plot:p19', color: '#4fae84', model: 'bush', tall: 0.7 },
  date: { id: 'date', name: 'نخيل تمر', kind: 'tree', seedItem: 'date_seed', produceItem: 'date', seedCost: 90, seed: 'fromBag', stages: [700000, 1500000, 2500000, 3600000], waterEvery: null, yields: [3, 5], xp: 7, unlock: 'plot:p20', color: '#c98f3f', model: 'tree', tall: 1.6 },
  saffron: { id: 'saffron', name: 'زعفران', kind: 'annual', seedItem: 'saffron_seed', produceItem: 'saffron', seedCost: 86, seed: 'fromBag', stages: [600000, 1300000, 2200000, 3200000], waterEvery: 140000, yields: [1, 3], xp: 7, unlock: 'plot:p21', color: '#c2410c', model: 'flower', tall: 0.45 },
  citrus: { id: 'citrus', name: 'برتقال', kind: 'tree', seedItem: 'citrus_seed', produceItem: 'citrus', seedCost: 70, seed: 'fromBag', stages: [800000, 1700000, 2900000, 4200000], waterEvery: null, yields: [3, 5], xp: 8, unlock: 'plot:p22', color: '#f08c1b', model: 'tree', tall: 1.45 },
};

export const ANIMALS = {
  chicken: { id: 'chicken', name: 'دجاجة', cost: 240, feedItem: 'feed_grain', produceItem: 'egg', extraProduce: { item: 'feather', chance: 0.3 }, cycle: 90000, feedPerCycle: 1, xp: 3, unlock: { plots: 3, needs: ['barley'] }, model: 'chicken', size: 0.55, priceDecay: null, happy: { decor: 1 } },
  duck: { id: 'duck', name: 'بطة', cost: 460, feedItem: 'feed_grain', produceItem: 'down', extraProduce: { item: 'egg', chance: 0.25 }, cycle: 110000, feedPerCycle: 1, xp: 3, unlock: { plots: 6, needs: ['corn'] }, model: 'duck', size: 0.6, priceDecay: null, happy: { decor: 1 } },
  rabbit: { id: 'rabbit', name: 'أرنب', cost: 380, feedItem: 'feed_herb', produceItem: 'fluff', extraProduce: { item: 'manure', chance: 0.3 }, cycle: 100000, feedPerCycle: 1, xp: 3, unlock: { plots: 7, needs: ['radish'] }, model: 'rabbit', size: 0.45, priceDecay: null, happy: { decor: 1 } },
  goat: { id: 'goat', name: 'ماعزة', cost: 900, feedItem: 'feed_hay', produceItem: 'milk_goat', extraProduce: { item: 'manure', chance: 0.25 }, cycle: 150000, feedPerCycle: 1, xp: 4, unlock: { plots: 9, needs: ['fava'] }, model: 'goat', size: 0.85, priceDecay: null, happy: { decor: 2 } },
  sheep: { id: 'sheep', name: 'نعجة', cost: 1150, feedItem: 'feed_hay', produceItem: 'wool', extraProduce: null, cycle: 180000, feedPerCycle: 1, xp: 4, unlock: { plots: 11, needs: ['flax'] }, model: 'sheep', size: 0.9, priceDecay: null, happy: { decor: 2 } },
  cow: { id: 'cow', name: 'بقرة', cost: 2600, feedItem: 'feed_total', produceItem: 'milk', extraProduce: { item: 'manure', chance: 0.4 }, cycle: 240000, feedPerCycle: 1, xp: 5, unlock: { plots: 13, needs: ['feeder'] }, model: 'cow', size: 1.3, priceDecay: null, happy: { decor: 2 } },
  beehive: { id: 'beehive', name: 'خلية نحل', cost: 1500, feedItem: 'feed_bloom', produceItem: 'honey', extraProduce: { item: 'wax', chance: 0.35 }, cycle: 210000, feedPerCycle: 1, xp: 4, unlock: { plots: 9, needs: ['chamomile'] }, model: 'beehive', size: 0.5, priceDecay: null, happy: { decor: 1 } },
  silkworm: { id: 'silkworm', name: 'دودة حرير', cost: 2200, feedItem: 'feed_leaf', produceItem: 'silk', extraProduce: null, cycle: 260000, feedPerCycle: 1, xp: 6, unlock: { plots: 14, needs: ['mushroom'] }, model: 'silkworm', size: 0.4, priceDecay: null, happy: { decor: 2 } },
  butterfly: { id: 'butterfly', name: 'مفرخة فراش', cost: 3200, feedItem: 'feed_bloom', produceItem: 'pollen', extraProduce: { item: 'dust', chance: 0.16 }, cycle: 300000, feedPerCycle: 1, xp: 7, unlock: { plots: 17, needs: ['berry'] }, model: 'butterfly', size: 0.5, priceDecay: null, happy: { decor: 3 } },
};

export const MACHINES = {
  mill: {
    id: 'mill', name: 'طاحونة', cost: 190, tier: 1, slots: 4, speedMult: 1, unlock: 'plot:p01', model: 'mill',
    recipes: [
      { in: { wheat: 3 }, out: { flour: 2, bran: 1, straw: 1 }, ms: 60000, xp: 3, needsPlayerLevel: 1 },
      { in: { paddy: 4 }, out: { rice: 3, bran: 2 }, ms: 90000, xp: 4, needsPlayerLevel: 9 },
      { in: { potato: 3 }, out: { starch: 3 }, ms: 120000, xp: 4, needsPlayerLevel: 7 },
    ],
    upgradeCost: [160, 380, 820], upgradeSlots: [1, 1, 1],
  },
  oven: {
    id: 'oven', name: 'فرن', cost: 240, tier: 1, slots: 2, speedMult: 1, unlock: 'crop:wheat', model: 'oven',
    recipes: [
      { in: { flour: 3, leaven: 1 }, out: { bread: 3 }, ms: 90000, xp: 4, needsPlayerLevel: 2 },
      { in: { rice: 2, milk: 2, sugar: 1 }, out: { pudding: 3 }, ms: 240000, xp: 5, needsPlayerLevel: 12 },
      { in: { flour: 2, date: 2, honey: 1 }, out: { pastry: 2 }, ms: 300000, xp: 6, needsPlayerLevel: 16 },
    ],
    upgradeCost: [200, 480, 1050], upgradeSlots: [1, 1, 1],
  },
  cake: {
    id: 'cake', name: 'قالب كيك', cost: 980, tier: 2, slots: 2, speedMult: 1, unlock: 'animal:chicken', model: 'oven',
    recipes: [
      { in: { flour: 2, egg: 2, honey: 2, sugar: 1 }, out: { cake: 2 }, ms: 180000, xp: 6, needsPlayerLevel: 5 },
      { in: { flour: 2, egg: 1, syrup: 1 }, out: { cookie: 3 }, ms: 120000, xp: 4, needsPlayerLevel: 4 },
    ],
    upgradeCost: [820, 1900, 4200], upgradeSlots: [1, 1, 1],
  },
  composter: {
    id: 'composter', name: 'كمبوست', cost: 110, tier: 1, slots: 4, speedMult: 1, unlock: 'plot:p02', model: 'composter',
    recipes: [
      { in: { weed: 5 }, out: { compost: 3 }, ms: 45000, xp: 2, needsPlayerLevel: 1 },
      { in: { manure: 1, straw: 2 }, out: { compost: 2 }, ms: 60000, xp: 2, needsPlayerLevel: 3 },
      { in: { radish: 3, straw: 1 }, out: { compost: 5 }, ms: 75000, xp: 2, needsPlayerLevel: 4 },
      { in: { compost: 3, bran: 2 }, out: { fertilizer: 2 }, ms: 150000, xp: 4, needsPlayerLevel: 5 },
      { in: { pomace: 2, bagasse: 2 }, out: { fertilizer: 2 }, ms: 180000, xp: 4, needsPlayerLevel: 13 },
    ],
    upgradeCost: [90, 220, 500], upgradeSlots: [1, 1, 1],
  },
  sawmill: {
    id: 'sawmill', name: 'منشرة', cost: 320, tier: 1, slots: 4, speedMult: 1, unlock: 'plot:p06', model: 'sawmill',
    recipes: [
      { in: { log: 2 }, out: { plank: 2 }, ms: 120000, xp: 3, needsPlayerLevel: 4 },
      { in: { wood: 2, log: 1 }, out: { plank: 3 }, ms: 150000, xp: 3, needsPlayerLevel: 4 },
    ],
    upgradeCost: [280, 660, 1400], upgradeSlots: [1, 1, 1],
  },
  carpenter: {
    id: 'carpenter', name: 'نجار', cost: 900, tier: 2, slots: 2, speedMult: 1, unlock: 'plot:p10', model: 'carpenter',
    recipes: [
      { in: { plank: 3 }, out: { crate: 2 }, ms: 210000, xp: 5, needsPlayerLevel: 6 },
      { in: { plank: 4, straw: 2 }, out: { loom_frame: 1 }, ms: 420000, xp: 6, needsPlayerLevel: 8 },
      { in: { plank: 2, stone: 3 }, out: { millstone: 1 }, ms: 480000, xp: 6, needsPlayerLevel: 8 },
    ],
    upgradeCost: [760, 1800, 3900], upgradeSlots: [1, 1, 1],
  },
  spindle: {
    id: 'spindle', name: 'مغزل', cost: 260, tier: 1, slots: 4, speedMult: 1, unlock: 'plot:p03', model: 'spindle',
    recipes: [
      { in: { cotton: 3 }, out: { thread: 2 }, ms: 90000, xp: 3, needsPlayerLevel: 3 },
      { in: { flax: 3 }, out: { thread: 2 }, ms: 100000, xp: 3, needsPlayerLevel: 8 },
      { in: { wool: 2 }, out: { yarn: 2 }, ms: 120000, xp: 4, needsPlayerLevel: 11 },
      { in: { silk: 2 }, out: { silk_thread: 2 }, ms: 240000, xp: 6, needsPlayerLevel: 15 },
    ],
    upgradeCost: [220, 520, 1150], upgradeSlots: [1, 1, 1],
  },
  loom: {
    id: 'loom', name: 'نول', cost: 700, tier: 2, slots: 2, speedMult: 1, unlock: 'plot:p08', model: 'loom',
    recipes: [
      { in: { thread: 3 }, out: { cloth: 2 }, ms: 240000, xp: 5, needsPlayerLevel: 6 },
      { in: { flax: 4 }, out: { linen: 2 }, ms: 200000, xp: 4, needsPlayerLevel: 8 },
      { in: { wool: 2, thread: 1 }, out: { felt: 2 }, ms: 270000, xp: 5, needsPlayerLevel: 11 },
      { in: { silk_thread: 2, cotton: 2 }, out: { silk_cloth: 2 }, ms: 480000, xp: 7, needsPlayerLevel: 15 },
    ],
    upgradeCost: [600, 1400, 3100], upgradeSlots: [1, 1, 1],
  },
  sewing: {
    id: 'sewing', name: 'خياطة', cost: 1300, tier: 2, slots: 2, speedMult: 1, unlock: 'plot:p12', model: 'sewing',
    recipes: [
      { in: { cloth: 1, straw: 2 }, out: { sack: 2 }, ms: 150000, xp: 4, needsPlayerLevel: 9 },
      { in: { cloth: 2, thread: 1 }, out: { garment: 1 }, ms: 600000, xp: 8, needsPlayerLevel: 14 },
      { in: { cloth: 2, wool: 2, down: 2 }, out: { quilt: 1 }, ms: 720000, xp: 8, needsPlayerLevel: 16 },
    ],
    upgradeCost: [1100, 2600, 5600], upgradeSlots: [1, 1, 1],
  },
  weaver: {
    id: 'weaver', name: 'نسّاج', cost: 1500, tier: 2, slots: 2, speedMult: 1, unlock: 'animal:sheep', model: 'weaver',
    recipes: [
      { in: { yarn: 4, cotton: 2 }, out: { rug: 1 }, ms: 540000, xp: 7, needsPlayerLevel: 12 },
      { in: { silk_thread: 3, yarn: 2 }, out: { tapestry: 1 }, ms: 540000, xp: 9, needsPlayerLevel: 17 },
    ],
    upgradeCost: [1300, 3100, 6800], upgradeSlots: [1, 1, 1],
  },
  dryer: {
    id: 'dryer', name: 'مجفف', cost: 380, tier: 1, slots: 4, speedMult: 1, unlock: 'plot:p09', model: 'dryer',
    recipes: [
      { in: { radish: 4 }, out: { chips: 3 }, ms: 100000, xp: 3, needsPlayerLevel: 3 },
      { in: { chamomile: 3 }, out: { dried_chamomile: 2 }, ms: 150000, xp: 4, needsPlayerLevel: 5 },
      { in: { mint: 3 }, out: { dried_mint: 2 }, ms: 150000, xp: 4, needsPlayerLevel: 14 },
      { in: { tomato: 4 }, out: { dried_tomato: 3 }, ms: 180000, xp: 4, needsPlayerLevel: 9 },
      { in: { berry: 3 }, out: { dried_berry: 2 }, ms: 240000, xp: 5, needsPlayerLevel: 12 },
      { in: { fig: 3 }, out: { dried_fig: 2 }, ms: 240000, xp: 5, needsPlayerLevel: 8 },
      { in: { date: 3 }, out: { dried_date: 2 }, ms: 260000, xp: 5, needsPlayerLevel: 18 },
      { in: { citrus: 3 }, out: { peel: 2 }, ms: 150000, xp: 4, needsPlayerLevel: 20 },
      { in: { mushroom: 3 }, out: { dry_mushroom: 2 }, ms: 210000, xp: 5, needsPlayerLevel: 11 },
    ],
    upgradeCost: [320, 760, 1700], upgradeSlots: [1, 1, 1],
  },
  press: {
    id: 'press', name: 'معصرة', cost: 780, tier: 2, slots: 4, speedMult: 1, unlock: 'plot:p11', model: 'press',
    recipes: [
      { in: { cane: 5 }, out: { syrup: 2, bagasse: 2 }, ms: 180000, xp: 5, needsPlayerLevel: 7 },
      { in: { olive: 6 }, out: { oil: 2, pomace: 2 }, ms: 300000, xp: 6, needsPlayerLevel: 13 },
      { in: { flax: 6 }, out: { oil_flax: 1, pomace: 2 }, ms: 330000, xp: 6, needsPlayerLevel: 9 },
    ],
    upgradeCost: [660, 1550, 3400], upgradeSlots: [1, 1, 1],
  },
  juicer: {
    id: 'juicer', name: 'عصارة', cost: 520, tier: 1, slots: 4, speedMult: 1, unlock: 'plot:p12', model: 'press',
    recipes: [
      { in: { citrus: 3 }, out: { juice: 2 }, ms: 90000, xp: 4, needsPlayerLevel: 20 },
      { in: { tomato: 4 }, out: { sauce: 2 }, ms: 120000, xp: 4, needsPlayerLevel: 9 },
      { in: { berry: 2, syrup: 1 }, out: { smoothie: 2 }, ms: 150000, xp: 5, needsPlayerLevel: 13 },
    ],
    upgradeCost: [430, 1000, 2200], upgradeSlots: [1, 1, 1],
  },
  ferment: {
    id: 'ferment', name: 'خمّار', cost: 1100, tier: 2, slots: 2, speedMult: 1, unlock: 'crop:grape', model: 'brewer',
    recipes: [
      { in: { paddy: 3 }, out: { leaven: 2 }, ms: 300000, xp: 4, needsPlayerLevel: 6 },
      { in: { grape: 6 }, out: { verjus: 2 }, ms: 420000, xp: 6, needsPlayerLevel: 7 },
      { in: { malt: 2, syrup: 1 }, out: { vinegar: 2 }, ms: 480000, xp: 6, needsPlayerLevel: 10 },
      { in: { milk: 3, leaven: 1 }, out: { yogurt: 2 }, ms: 240000, xp: 5, needsPlayerLevel: 13 },
    ],
    upgradeCost: [900, 2200, 4800], upgradeSlots: [1, 1, 1],
  },
  roaster: {
    id: 'roaster', name: 'محمصة', cost: 1600, tier: 2, slots: 2, speedMult: 1, unlock: 'plot:p14', model: 'roaster',
    recipes: [
      { in: { coffee_bean: 4 }, out: { roast_coffee: 3 }, ms: 180000, xp: 6, needsPlayerLevel: 10 },
      { in: { roast_coffee: 1 }, out: { espresso: 1 }, ms: 90000, xp: 4, needsPlayerLevel: 11 },
      { in: { cacao: 4 }, out: { cacao_nib: 3 }, ms: 210000, xp: 6, needsPlayerLevel: 12 },
      { in: { barley: 4 }, out: { malt: 2 }, ms: 150000, xp: 4, needsPlayerLevel: 6 },
    ],
    upgradeCost: [1400, 3200, 7000], upgradeSlots: [1, 1, 1],
  },
  candy: {
    id: 'candy', name: 'مصنّع حلوى', cost: 1400, tier: 2, slots: 2, speedMult: 1, unlock: 'plot:p16', model: 'candy',
    recipes: [
      { in: { syrup: 2 }, out: { sugar: 3 }, ms: 240000, xp: 5, needsPlayerLevel: 9 },
      { in: { sugar: 2, berry: 2 }, out: { candy: 2 }, ms: 300000, xp: 6, needsPlayerLevel: 13 },
      { in: { fig: 3, sugar: 1 }, out: { jam: 2 }, ms: 270000, xp: 5, needsPlayerLevel: 8 },
      { in: { berry: 3, sugar: 1 }, out: { jam: 3 }, ms: 300000, xp: 6, needsPlayerLevel: 13 },
    ],
    upgradeCost: [1200, 2800, 6200], upgradeSlots: [1, 1, 1],
  },
  herbal: {
    id: 'herbal', name: 'عطّارة', cost: 850, tier: 2, slots: 2, speedMult: 1, unlock: 'plot:p09', model: 'herbal',
    recipes: [
      { in: { dried_chamomile: 2, honey: 1 }, out: { potion_calm: 1 }, ms: 300000, xp: 6, needsPlayerLevel: 6 },
      { in: { dried_mint: 2, syrup: 1 }, out: { tea_mint: 3 }, ms: 180000, xp: 4, needsPlayerLevel: 14 },
      { in: { saffron: 1, honey: 1, date: 1 }, out: { tonic: 2 }, ms: 360000, xp: 7, needsPlayerLevel: 19 },
      { in: { wax: 1, oil_flax: 1, dried_mint: 2 }, out: { balm: 2 }, ms: 420000, xp: 7, needsPlayerLevel: 15 },
    ],
    upgradeCost: [720, 1700, 3800], upgradeSlots: [1, 1, 1],
  },
  cheese: {
    id: 'cheese', name: 'أجبان', cost: 2200, tier: 2, slots: 2, speedMult: 1, unlock: 'animal:cow', model: 'cheese',
    recipes: [
      { in: { milk: 4 }, out: { cheese: 2, whey: 1 }, ms: 360000, xp: 6, needsPlayerLevel: 13 },
      { in: { milk_goat: 3 }, out: { cheese_goat: 2 }, ms: 330000, xp: 6, needsPlayerLevel: 10 },
      { in: { whey: 3, syrup: 1 }, out: { ricotta: 2 }, ms: 240000, xp: 5, needsPlayerLevel: 14 },
    ],
    upgradeCost: [1800, 4300, 9500], upgradeSlots: [1, 1, 1],
  },
  choco: {
    id: 'choco', name: 'مصنّع شوكولاتة', cost: 3200, tier: 3, slots: 2, speedMult: 1, unlock: 'crop:cacao', model: 'choco',
    recipes: [
      { in: { cacao_nib: 3, sugar: 2, milk: 2 }, out: { choco_bar: 3 }, ms: 600000, xp: 8, needsPlayerLevel: 14 },
      { in: { choco_bar: 2, espresso: 1, honey: 1 }, out: { truffle: 3 }, ms: 900000, xp: 9, needsPlayerLevel: 16 },
    ],
    upgradeCost: [2700, 6400, 14000], upgradeSlots: [1, 1, 1],
  },
  perfume: {
    id: 'perfume', name: 'عطّار', cost: 5200, tier: 3, slots: 2, speedMult: 1, unlock: 'plot:p21', model: 'perfume',
    recipes: [
      { in: { dried_chamomile: 3, peel: 2, oil: 1 }, out: { perfume_floral: 2 }, ms: 900000, xp: 8, needsPlayerLevel: 18 },
      { in: { saffron: 2, oil: 1 }, out: { attar: 1 }, ms: 1200000, xp: 9, needsPlayerLevel: 19 },
      { in: { wax: 2, peel: 2, sugar: 1 }, out: { incense: 2 }, ms: 720000, xp: 7, needsPlayerLevel: 17 },
      { in: { dried_berry: 2, pollen: 2, silk_thread: 1, attar: 1 }, out: { whisper: 1 }, ms: 1500000, xp: 12, needsPlayerLevel: 22 },
    ],
    upgradeCost: [4400, 10500, 23000], upgradeSlots: [1, 1, 1],
  },
  feeder: {
    id: 'feeder', name: 'علّافة', cost: 450, tier: 1, slots: 4, speedMult: 1, unlock: 'plot:p05', model: 'mill',
    recipes: [
      { in: { barley: 2, bran: 1 }, out: { feed_grain: 4 }, ms: 60000, xp: 2, needsPlayerLevel: 3 },
      { in: { corn: 3, straw: 2 }, out: { feed_total: 5 }, ms: 75000, xp: 3, needsPlayerLevel: 10 },
      { in: { radish: 3, straw: 2 }, out: { feed_herb: 5 }, ms: 90000, xp: 3, needsPlayerLevel: 7 },
      { in: { fava: 2, straw: 3 }, out: { feed_hay: 3 }, ms: 90000, xp: 3, needsPlayerLevel: 8 },
      { in: { chamomile: 2, bran: 2 }, out: { feed_bloom: 4 }, ms: 120000, xp: 4, needsPlayerLevel: 9 },
      { in: { mushroom: 1, flax: 2 }, out: { feed_leaf: 4 }, ms: 150000, xp: 5, needsPlayerLevel: 14 },
    ],
    upgradeCost: [380, 900, 2000], upgradeSlots: [1, 1, 1],
  },
  /* القاطرة كانت ترث من base.js وصفاً وحيداً يطلب «potion_whisper» الذي لا
     يُصنّع في هذا الجدول — أي آلة تُبنى ولا تعمل أبداً. أعيدت بوصفات تشتغل. */
  still: {
    id: 'still', name: 'قاطرة تقطير', cost: 3600, tier: 3, slots: 2, speedMult: 1, unlock: 'plot:p20', model: 'brewer',
    recipes: [
      { in: { mint: 5, chamomile: 3, honey: 1 }, out: { potion_calm: 3 }, ms: 360000, xp: 8, needsPlayerLevel: 13 },
      { in: { cane: 4, peel: 2 }, out: { syrup: 4 }, ms: 420000, xp: 7, needsPlayerLevel: 15 },
      { in: { saffron: 1, oil: 1, peel: 2 }, out: { attar: 2 }, ms: 900000, xp: 10, needsPlayerLevel: 19 },
      { in: { dried_berry: 3, pollen: 3, attar: 1 }, out: { whisper: 1 }, ms: 1320000, xp: 13, needsPlayerLevel: 23 },
    ],
    upgradeCost: [3200, 7800, 17000], upgradeSlots: [1, 1, 1],
  },
};

export const DECOR = {
  fence_wood: { id: 'fence_wood', name: 'شبك خشبي', cost: 45, kind: 'fence', bonus: { energyRegenMs: null, xpGain: null, sellBonus: null, happy: 1, light: null }, unlock: 'start', desc: 'يحدّ الحقل ويريح الحيوانات.' },
  fence_stone: { id: 'fence_stone', name: 'سياج حجري', cost: 140, kind: 'fence', bonus: { energyRegenMs: null, xpGain: 0.02, sellBonus: null, happy: 1, light: null }, unlock: 'plot:p03', desc: 'أشعث لكنه يصمد دهرا.' },
  lamp_oil: { id: 'lamp_oil', name: 'فانوس زيتي', cost: 95, kind: 'lamp', bonus: { energyRegenMs: null, xpGain: null, sellBonus: null, happy: null, light: 1 }, unlock: 'start', desc: 'ضوء صغير يطيل العمل.' },
  lamp_jar: { id: 'lamp_jar', name: 'جرة مضيئة', cost: 280, kind: 'lamp', bonus: { energyRegenMs: 6000, xpGain: null, sellBonus: null, happy: null, light: 2 }, unlock: 'plot:p09', desc: 'ضوء يبدد تعب الليل.' },
  bed_chamomile: { id: 'bed_chamomile', name: 'مشتل بابونج', cost: 75, kind: 'flowerbed', bonus: { energyRegenMs: null, xpGain: null, sellBonus: null, happy: 1, light: null }, unlock: 'plot:p09', desc: 'ريحة تفتح النفس.' },
  bed_berry: { id: 'bed_berry', name: 'مشتل توت زينة', cost: 190, kind: 'flowerbed', bonus: { energyRegenMs: null, xpGain: null, sellBonus: 0.02, happy: 1, light: null }, unlock: 'plot:p17', desc: 'يحّب المارّة بسلتك.' },
  statue_cat: { id: 'statue_cat', name: 'تمثال قط', cost: 420, kind: 'statue', bonus: { energyRegenMs: null, xpGain: 0.05, sellBonus: null, happy: null, light: null }, unlock: 'plot:p12', desc: 'يراقب كل حبة ويعلّمك.' },
  statue_owl: { id: 'statue_owl', name: 'تمثال بومة', cost: 700, kind: 'statue', bonus: { energyRegenMs: null, xpGain: null, sellBonus: null, happy: 2, light: 1 }, unlock: 'plot:p18', desc: 'حارسة الهمسات الليلية.' },
  well_old: { id: 'well_old', name: 'بئر قديم', cost: 360, kind: 'well', bonus: { energyRegenMs: 8000, xpGain: null, sellBonus: null, happy: null, light: null }, unlock: 'plot:p04', desc: 'ماؤه تبرد التعب سريعا.' },
  bench_wood: { id: 'bench_wood', name: 'مقعد خشبي', cost: 160, kind: 'bench', bonus: { energyRegenMs: 5000, xpGain: null, sellBonus: null, happy: 1, light: null }, unlock: 'plot:p10', desc: 'استراحة قصيرة تكفي.' },
  bench_stone: { id: 'bench_stone', name: 'مقعد حجر', cost: 320, kind: 'bench', bonus: { energyRegenMs: null, xpGain: 0.03, sellBonus: null, happy: null, light: null }, unlock: 'plot:p06', desc: 'مكان التأمل بعد الحرث.' },
  arc_flowers: { id: 'arc_flowers', name: 'قوس زهور', cost: 540, kind: 'arc', bonus: { energyRegenMs: null, xpGain: null, sellBonus: 0.03, happy: 2, light: null }, unlock: 'plot:p16', desc: 'بوابتك إلى السوق الكبير.' },
  ring_mushroom: { id: 'ring_mushroom', name: 'حلقة فطر', cost: 660, kind: 'mushroomring', bonus: { energyRegenMs: 6000, xpGain: 0.02, sellBonus: null, happy: null, light: 1 }, unlock: 'plot:p13', desc: 'دائرة قديمة تشدّ النفَس.' },
  house_bird: { id: 'house_bird', name: 'صندوق عصافير', cost: 250, kind: 'birdhouse', bonus: { energyRegenMs: null, xpGain: null, sellBonus: 0.01, happy: 1, light: null }, unlock: 'plot:p05', desc: 'زوار يغنّون مقابل الحبوب.' },
};

/* منحنى الثمن يُقرأ بالدخل لا بالرقم. الطاقة 30 نقطة/ساعة، والقيمة الحقيقية
   تجيء من سلاسل الآلات (كاكاو وتوت يرفعان الغلة 6-7 أضعاف)، أي أن النصف
   الأخير يدخل 🪙3-6 آلاف/ساعة. على هذا المقياس كان جسر الثاني 26,000 يطلب
   20-30 ساعة من أضعف مرحلة دخل — وهو البوابة الوحيدة لباقي القصة كلها.
   ذيل الغلات كان يقفزان قفزتين أكبر من الدخل، فخُفّضا مع الحفاظ على النسبة. */
export const PLOT_COST = {
  p00: 0, p01: 120, p02: 170, p03: 240, p04: 340, p05: 480, p06: 700, p07: 940, p08: 1280,
  p09: 1750, p10: 2380, p11: 3250, p12: 4400, p13: 6200, p14: 8600, p15: 12000, p16: 15000,
  p17: 20000, p18: 26000, p19: 34000, p20: 44000, p21: 62000, p22: 95000, p23: 150000,
  br1: 900, br2: 7500,
};

export const PLOT_REWARD = {
  p01: { seed: 'barley', lore: 'lore-01', relic: null, gold: 45 },
  p02: { seed: 'radish', lore: 'lore-02', relic: 'rel-1', gold: 60 },
  p03: { seed: 'cotton', lore: 'lore-03', relic: null, gold: 85 },
  p04: { seed: 'fava', lore: 'lore-04', relic: 'rel-2', gold: 120 },
  p05: { seed: 'corn', lore: 'lore-05', relic: null, gold: 170 },
  p06: { seed: 'grape', lore: 'lore-06', relic: null, gold: 260 },
  p07: { seed: 'potato', lore: 'lore-07', relic: null, gold: 340 },
  p08: { seed: 'flax', lore: 'lore-08', relic: null, gold: 470 },
  p09: { seed: 'chamomile', lore: 'lore-09', relic: 'rel-3', gold: 640 },
  p10: { seed: 'fig', lore: 'lore-10', relic: null, gold: 880 },
  p11: { seed: 'sugarcane', lore: 'lore-11', relic: null, gold: 1200 },
  p12: { seed: 'tomato', lore: 'lore-12', relic: null, gold: 1650 },
  p13: { seed: 'mushroom', lore: 'lore-13', relic: 'rel-4', gold: 2300 },
  p14: { seed: 'coffee', lore: 'lore-14', relic: null, gold: 3200 },
  p15: { seed: 'cacao', lore: 'lore-15', relic: null, gold: 4400 },
  p16: { seed: 'rice', lore: 'lore-16', relic: null, gold: 6200 },
  p17: { seed: 'berry', lore: 'lore-17', relic: 'rel-5', gold: 8600 },
  p18: { seed: 'olive', lore: 'lore-18', relic: null, gold: 12000 },
  p19: { seed: 'mint', lore: 'lore-19', relic: null, gold: 17000 },
  p20: { seed: 'date', lore: 'lore-20', relic: null, gold: 21000 },
  p21: { seed: 'saffron', lore: 'lore-21', relic: null, gold: 30000 },
  p22: { seed: 'citrus', lore: 'lore-22', relic: null, gold: 50000 },
  p23: { seed: null, lore: 'lore-23', relic: 'rel-6', gold: 90000 },
};

export const ENERGY = {
  base: 20, perLevelsEvery: 5, perLevelGain: 1, regenMs: 120000,
  drinks: { potion_calm: 8, espresso: 5, cake: 6, tea_mint: 3, whisper: 15 },
};

export const SELL = { bulk: { 10: 1.0, 50: 1.05, 100: 1.12 }, dailyMarket: true, priceWave: 0.08 };

export const XP = {
  actions: { till: 1, plant: 1, water: 1, harvest: 3, craft: 4, animalFeed: 2, animalCollect: 2, buy: 1, puzzle: 45, newPlot: 25 },
  levelTable: [0, 14, 50, 114, 209, 338, 504, 709, 956, 1246, 1582, 1965, 2397, 2879, 3413, 4001, 4643, 5341, 6097, 6911, 7785, 8720, 9717, 10777, 11901, 13090, 14345, 15668, 17059, 18519],
};

export const SHOP = {
  tabs: [
    { id: 'seeds', name: 'بذور' }, { id: 'animals', name: 'حيوانات' }, { id: 'tools', name: 'أدوات' },
    { id: 'decor', name: 'زينة' }, { id: 'build', name: 'بناء' }, { id: 'drinks', name: 'وصفات' },
  ],
};

export const TOOLS = {
  hoe: { id: 'hoe', name: 'مجرفة حرث', cost: 0, unlock: 'start', action: 'till', energy: 2, desc: 'تقلب التراب استعدادا للبذر.' },
  watering_can: { id: 'watering_can', name: 'دلّو ماء', cost: 0, unlock: 'start', action: 'water', energy: 1, desc: 'يروي النباتات في وقتها.' },
  sickle: { id: 'sickle', name: 'منجل حصاد', cost: 0, unlock: 'start', action: 'harvest', energy: 1, desc: 'يقطع السنابل دفعة واحدة.' },
  weeder: { id: 'weeder', name: 'منشلة أعشاب', cost: 0, unlock: 'start', action: 'clean', energy: 2, desc: 'تنظّف المخطوط من الحشائش.' },
  axe: { id: 'axe', name: 'فأس قطع', cost: 60, unlock: 'plot:p01', action: 'axe', energy: 3, desc: 'يزيل الكعيب ويجلب الجذوع.' },
};

/* تكلفة التصفية بالطاقة. السقف الأول 20، فأي صنف يكلف أكثر منها لا يمكن
   إزالته إطلاقًا قبل المستوى العشرين — حجر بـ 24 كان جدارًا صامتًا. */
export const CLEAR_COST = { weed: 1, rock: 3, stump: 4, log: 3, tree: 4, mush: 1, flower: 1 };

export const START = {
  gold: 300, ownedPlots: ['p00'], items: { wheat_seed: 10, bread: 2, compost: 2 }, crops: ['wheat'],
};
