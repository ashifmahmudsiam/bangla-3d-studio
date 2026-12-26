/* character.js: কোড দিয়ে বানানো কার্টুন চরিত্র। কোনো বাইরের 3D ফাইল লাগে না। */
(function (B3) {
  'use strict';
  const T3 = THREE, K = B3.K, PI = Math.PI;
  const { box, sph, cyl, cone, cap, tor, lathe, ribbon, G, live, mat, tube } = K;
  const HR = 0.34, LK = B3.LOOKS; // মাথার মাপ; LK: গোলগাল ধাঁচের মাথা, চুল, চোখ (looks.js)

  // jhuli.js এর মতো ফাইল এখানে নতুন মুখ, চুল, মুকুট, গলার ও হাতের জিনিস যোগ করে
  const X = B3.CHAR_EXT = { race: {}, hair: {}, head: {}, neck: {}, hand: {}, extra: null };

  /* ---------- যা যা বদলানো যায় ---------- */
  const opt = (o) => Object.entries(o).map(([v, n]) => ({ v, n }));
  B3.CHAR_FIELDS = [
    { g: ['শরীর', 'Body'] },
    { k: 'look', t: 'select', n: ['রূপ', 'Look'], o: opt({ film: ['সিনেমা (কার্টুন)', 'Film (cartoon)'], real: ['আসল মানুষ', 'Real human'], old: ['আগের রূপ', 'Earlier look'] }), get: (p) => (['old', 'real'].includes(p.look) ? p.look : 'film') },
    { k: 'style', t: 'select', n: ['আগের রূপের ধাঁচ', 'Style of the earlier look'], o: opt({ cute: ['গোলগাল কার্টুন', 'Cute cartoon'], golpo: ['গল্পের ধাঁচ (কাজল-টানা চোখ)', 'Storybook'], bangali: ['বাঙালি চেহারা', 'Bengali face']}) },
    { k: 'race', t: 'select', n: ['ধরন', 'Kind'], o: opt({ human: ['মানুষ', 'Human'] }) },
    { k: 'years', t: 'num', n: ['বয়স (বছর)', 'Age (years)'], min: 2, max: 100, step: 1, get: (p) => B3.yearsOf(p) },
    { k: 'voice', t: 'select', n: ['কণ্ঠ', 'Voice'], o: opt({ m: ['পুরুষ / ছেলে', 'Male'], f: ['নারী / মেয়ে', 'Female'] }), get: (p) => B3.voiceKind(p) },
    { k: 'vp', t: 'num', n: ['গলার সুর (চিকন = বেশি)', 'Voice pitch'], min: 0.7, max: 1.4, step: 0.01, d: 1 },
    { k: 'height', t: 'num', n: ['উচ্চতা', 'Height'], min: 0.12, max: 2.2, step: 0.01 },
    { k: 'build', t: 'num', n: ['স্বাস্থ্য', 'Build'], min: 0.75, max: 1.6, step: 0.01 },
    { k: 'skin', t: 'color', n: ['গায়ের রং', 'Skin'], sw: ['#f0c8a0', '#dca878', '#c68a5a', '#a86e42', '#855230', '#5f3a22'] },
    { g: ['চুল ও মুখ', 'Hair and face'] },
    { k: 'face', t: 'select', n: ['মুখের গড়ন (বাঙালি চেহারায়)', 'Face shape (Bengali style)'], o: opt({ oval: ['ডিমের মতো', 'Oval'], round: ['গোল', 'Round'], long: ['লম্বাটে', 'Long'], square: ['চওড়া চোয়াল', 'Square'] }) },
    { k: 'nose', t: 'select', n: ['নাক (বাঙালি চেহারায়)', 'Nose (Bengali style)'], o: opt({ mid: ['মাঝারি', 'Medium'], wide: ['চওড়া', 'Wide'], sharp: ['খাড়া', 'Sharp'], small: ['ছোট', 'Small'] }) },
    { k: 'lips', t: 'select', n: ['ঠোঁটের ধরন', 'Lip type'], o: opt({ auto: ['নিজে থেকে (বয়স ও চেহারা দেখে)', 'Automatic (by age and face)'], thin: ['পাতলা', 'Thin'], medium: ['মাঝারি', 'Medium'], full: ['ভরাট', 'Full'], heart: ['পানপাতা', 'Heart'], wide: ['চওড়া', 'Wide'], lower: ['নিচেরটা ভরাট', 'Fuller lower lip'], upper: ['উপরেরটা ভরাট', 'Fuller upper lip'] }) },
    { k: 'hair', t: 'select', n: ['চুল', 'Hair'], o: opt({ short: ['ছোট চুল', 'Short'], side: ['সিঁথি কাটা', 'Side part'], spiky: ['খাড়া চুল', 'Spiky'], curly: ['কোঁকড়া', 'Curly'], long: ['লম্বা চুল', 'Long'], wavy: ['ঢেউ খেলানো', 'Wavy'], bob: ['কাঁধ পর্যন্ত', 'Shoulder length'], pony: ['ঝুঁটি', 'Ponytail'], bun: ['খোঁপা', 'Bun'], braids: ['দুই বেণী', 'Two braids'], bald: ['টাক', 'Balding'], none: ['চুল নেই', 'None'] }) },
    { k: 'hairColor', t: 'color', n: ['চুলের রং', 'Hair colour'], sw: ['#17120f', '#3a2416', '#6b4a2c', '#8d8d8d', '#ececec'] },
    { k: 'dye', t: 'bool', n: ['বয়সে চুল পাকবে না', 'Hair stays dark with age'] },
    { k: 'beard', t: 'select', n: ['দাড়ি-গোঁফ', 'Beard'], o: opt({ none: ['নেই', 'None'], mustache: ['গোঁফ', 'Moustache'], short: ['ছোট দাড়ি', 'Short beard'], full: ['চাপ দাড়ি', 'Full beard'], goatee: ['থুতনির দাড়ি', 'Goatee'], long: ['লম্বা দাড়ি', 'Long beard'] }) },
    { k: 'glasses', t: 'select', n: ['চশমা', 'Glasses'], o: opt({ none: ['নেই', 'None'], round: ['গোল', 'Round'], square: ['চারকোনা', 'Square'], cat: ['কোনা তোলা', 'Cat-eye'], sun: ['কালো', 'Sunglasses'], sunsq: ['কালো চারকোনা', 'Square sunglasses'] }) },
    { k: 'glassColor', t: 'color', n: ['ফ্রেমের রং', 'Frame colour'], sw: ['#2b2320', '#c9a24a', '#b3202a', '#2f6d8c', '#ffffff'], base: '#2b2320' },
    { k: 'tip', t: 'bool', n: ['কপালে টিপ', 'Forehead tip'] },
    { k: 'lash', t: 'bool', n: ['চোখের পাপড়ি', 'Eyelashes'] },
    { k: 'sindur', t: 'bool', n: ['সিঁথির সিঁদুর', 'Sindoor'] },
    { g: ['পোশাক', 'Clothes'] },
    { k: 'top', t: 'select', n: ['উপরের পোশাক', 'Top'], o: opt({ shirt: ['শার্ট', 'Shirt'], tshirt: ['টি-শার্ট', 'T-shirt'], panjabi: ['পাঞ্জাবি', 'Panjabi'], kameez: ['কামিজ', 'Kameez'], blouse: ['ব্লাউজ', 'Blouse'], genji: ['গেঞ্জি', 'Vest'], coat: ['কোট-টাই', 'Suit and tie'], borka: ['বোরকা', 'Borka'], fullshirt: ['ফুল হাতা শার্ট', 'Long-sleeved shirt'], fatua: ['ফতুয়া', 'Fatua'], sweater: ['সোয়েটার', 'Sweater'], hoodie: ['হুডি', 'Hoodie'], frock: ['ফ্রক', 'Frock'], bare: ['খালি গা', 'Bare'] }) },
    { k: 'topColor', t: 'color', n: ['উপরের রং', 'Top colour'] },
    { k: 'bottom', t: 'select', n: ['নিচের পোশাক', 'Bottom'], o: opt({ pant: ['প্যান্ট', 'Trousers'], half: ['হাফ প্যান্ট', 'Shorts'], pajama: ['পায়জামা', 'Pajama'], lungi: ['লুঙ্গি', 'Lungi'], dhuti: ['ধুতি', 'Dhuti'], saree: ['শাড়ি', 'Saree'], skirt: ['স্কার্ট', 'Skirt'], salwar: ['সালোয়ার', 'Salwar'], jeans: ['জিন্স', 'Jeans'], ghagra: ['ঘাগরা (লম্বা স্কার্ট)', 'Long skirt'], kuchi: ['কুঁচি পায়জামা', 'Gathered pajama'] }) },
    { k: 'bottomColor', t: 'color', n: ['নিচের রং', 'Bottom colour'] },
    { k: 'pattern', t: 'select', n: ['কাপড়ের নকশা', 'Cloth pattern'], o: opt({ plain: ['সাদামাটা', 'Plain'], check: ['চেক', 'Check'], jamdani: ['জামদানি', 'Jamdani'], dots: ['বুটি', 'Dots'], flower: ['ফুল', 'Flower'], stripe: ['ডোরা', 'Stripe'], ...K.MOTIFS }) },
    { k: 'accent', t: 'color', n: ['পাড় / নকশার রং', 'Border colour'] },
    { k: 'work', t: 'select', n: ['পাঞ্জাবিতে সুতার কাজ', 'Embroidery on the panjabi'], get: (p) => p.work || 'none', o: opt({ none: ['নেই', 'None'], naksha: ['গলা, বুক, হাতা, ঝুলে নকশা', 'Collar, chest, cuffs and hem'] }) },
    { k: 'workColor', t: 'color', n: ['সুতার কাজের রং', 'Embroidery colour'], sw: ['#3f8f6a', '#b8892e', '#8a2434', '#2f5fa8', '#6a5a4a'], base: '#3f8f6a' },
    { k: 'botPat', t: 'select', n: ['নিচের কাপড়ের আলাদা নকশা', 'Own pattern for the bottom'], get: (p) => p.botPat || '', o: [{ v: '', n: ['উপরের মতোই', 'Same as above'] }, ...opt({ plain: ['সাদামাটা', 'Plain'], check: ['চেক', 'Check'], jamdani: ['জামদানি', 'Jamdani'], dots: ['বুটি', 'Dots'], flower: ['ফুল', 'Flower'], stripe: ['ডোরা', 'Stripe'], ...K.MOTIFS })] },
    { k: 'botAccent', t: 'color', n: ['নিচের নকশার রং', 'Bottom pattern colour'], base: '#f2c14e' },
    { k: 'shoe', t: 'select', n: ['জুতা', 'Shoes'], o: opt({ bare: ['খালি পা', 'Barefoot'], sandal: ['স্যান্ডেল', 'Sandals'], shoe: ['জুতা', 'Shoes'], keds: ['কেডস', 'Sneakers'], boot: ['বুট', 'Boots'], heel: ['হিল', 'Heels'], nagra: ['নাগরা', 'Nagra'] }) },
    { k: 'shoeColor', t: 'color', n: ['জুতার রং', 'Shoe colour'], sw: ['#2a2422', '#5b3a22', '#ffffff', '#b3202a', '#2f6d8c', '#c9a24a'], base: '#2a2422' },
    { g: ['সাজসজ্জা', 'Accessories'] },
    { k: 'head', t: 'select', n: ['মাথায়', 'Headwear'], o: opt({ none: ['কিছু না', 'None'], tupi: ['টুপি', 'Tupi'], hijab: ['হিজাব', 'Hijab'], ghomta: ['ঘোমটা', 'Ghomta'], mathal: ['মাথাল', 'Mathal (farmer hat)'], gamcha: ['গামছা বাঁধা', 'Gamcha tied'], flag: ['পতাকা ফিতা', 'Flag headband'], pagri: ['পাগড়ি', 'Pagri'], cap: ['ক্যাপ', 'Cap'], flower: ['ফুল', 'Flowers'], crown: ['মুকুট', 'Crown'] }) },
    { k: 'headColor', t: 'color', n: ['মাথার জিনিসের রং', 'Headwear colour'] },
    { k: 'neck', t: 'select', n: ['গলায় / কাঁধে', 'Neck / shoulder'], o: opt({ none: ['কিছু না', 'None'], gamcha: ['গামছা', 'Gamcha'], orna: ['ওড়না', 'Orna'], garland: ['ফুলের মালা', 'Garland'], bag: ['স্কুল ব্যাগ', 'School bag'], tie: ['টাই', 'Tie'] }) },
    { k: 'neckColor', t: 'color', n: ['গলার জিনিসের রং', 'Neck item colour'] },
    { k: 'hand', t: 'select', n: ['ডান হাতে', 'Right hand'], o: opt({ none: ['কিছু না', 'None'], book: ['বই', 'Book'], flag: ['পতাকা', 'Flag'], phone: ['ফোন', 'Phone'], mic: ['মাইক', 'Mic'], stick: ['লাঠি', 'Stick'], kodal: ['কোদাল', 'Spade'], kaste: ['কাস্তে', 'Sickle'], pen: ['কলম / চক', 'Pen / chalk'], umbrella: ['ছাতা', 'Umbrella'], flower: ['ফুল', 'Flower'], balloon: ['বেলুন', 'Balloon'], boitha: ['বৈঠা', 'Oar'], rifle: ['রাইফেল', 'Rifle'], bag: ['বাজারের ব্যাগ', 'Shopping bag'] }) },
    { k: 'hand2', t: 'select', n: ['বাঁ হাতে', 'Left hand'], o: opt({ none: ['কিছু না', 'None'], book: ['বই', 'Book'], flag: ['পতাকা', 'Flag'], ektara: ['একতারা', 'Ektara'], bag: ['বাজারের ব্যাগ', 'Shopping bag'], kolsi: ['কলসি', 'Water pot'], flower: ['ফুল', 'Flower'], balloon: ['বেলুন', 'Balloon'] }) },
    { k: 'ear', t: 'select', n: ['কানে', 'Earrings'], get: (p) => p.ear || 'auto', o: opt({ auto: ['যেমন ছিল', 'As before'], none: ['কিছু না', 'None'], stud: ['টপ', 'Studs'], ring: ['রিং', 'Hoops'], jhumka: ['ঝুমকা', 'Jhumka'] }) },
    { k: 'earColor', t: 'color', n: ['কানের জিনিসের রং', 'Earring colour'], sw: ['#e8b93c', '#d9dde2', '#b3202a', '#2f8f6d'], base: '#e8b93c' },
    { k: 'wrist', t: 'select', n: ['কবজিতে', 'Wrist'], get: (p) => p.wrist || 'none', o: opt({ none: ['কিছু না', 'None'], watch: ['ঘড়ি', 'Watch'], churi: ['কাচের চুড়ি', 'Glass bangles'], band: ['রিস্টব্যান্ড', 'Wristband'] }) },
    { k: 'wristColor', t: 'color', n: ['কবজির জিনিসের রং', 'Wrist colour'], sw: ['#2a1d14', '#b3202a', '#0a6a4a', '#c9a24a'], base: '#b3202a' },
    { k: 'mask', t: 'bool', n: ['মুখে মাস্ক', 'Face mask'] },
    { k: 'maskColor', t: 'color', n: ['মাস্কের রং', 'Mask colour'], sw: ['#8fc4dd', '#ffffff', '#23232c', '#0a6a4a'], base: '#8fc4dd' },
    { k: 'dhol', t: 'bool', n: ['গলায় ঢোল', 'Dhol drum'] },
    { k: 'habit', t: 'select', d: 'auto', n: ['চুপচাপ থাকলে কী করবে', 'Habit when idle'], o: [{ v: 'auto', n: ['নিজে থেকে নানা কিছু', 'Automatic'] }, { v: 'none', n: ['কিছু না', 'Nothing'] }, ...Object.entries(B3.ACTIONS).filter(([, a]) => a.g === 'habit').map(([v, a]) => ({ v, n: a.n }))] },
    { k: 'still', t: 'bool', n: ['মূর্তি (শ্বাস নেবে না)', 'Statue (no breathing)'] }
  ];
  B3.CHAR_DEF = { habit: 'auto', lips: 'auto',
    style: 'cute', face: 'oval', nose: 'mid', race: 'human', age: 'adult', height: 1, build: 1, skin: '#c68a5a', hair: 'short', hairColor: '#17120f', beard: 'none', glasses: 'none', tip: false, lash: false,
    top: 'shirt', topColor: '#3f7fb5', bottom: 'pant', bottomColor: '#3b4252', pattern: 'plain', accent: '#f2c14e', shoe: 'sandal',
    head: 'none', headColor: '#ffffff', neck: 'none', neckColor: '#d6432f', hand: 'none', hand2: 'none', dhol: false
  };

  /* ---------- বয়স: ২ থেকে ১০০ বছর ---------- */
  // পুরোনো প্রজেক্টে বছর নেই, শুধু age: 'child' ইত্যাদি আছে
  B3.yearsOf = (p) => B3.clamp(Math.round(p.years || { child: 9, teen: 15, adult: 30, old: 72 }[p.age] || 30), 2, 100);
  // বয়স, শরীরের মাপ, মাথার মাপ, কুঁজো ভাব
  const AGES = [[2, 0.5, 1.4, 0], [5, 0.6, 1.27, 0], [9, 0.72, 1.16, 0], [15, 0.88, 1.06, 0], [20, 1, 1, 0], [55, 1, 1, 0], [72, 0.95, 1, 0.16], [100, 0.86, 1.02, 0.36]];
  B3.ageShape = (p) => { const y = B3.yearsOf(p); for (let i = 1; i < AGES.length; i++) if (y <= AGES[i][0]) { const a = AGES[i - 1], b = AGES[i], k = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((j) => B3.lerp(a[j], b[j], k)); } return AGES[AGES.length - 1].slice(1); };

  // কণ্ঠের ধরন: নিজে বাছা, নইলে জাত অনুযায়ী, নইলে নারী-পুরুষ
  B3.voiceKind = (p) => p.voice || (X.race[p.race] ? { rakshas: p.lash ? 'rakshasi' : 'rakshas', byangoma: 'pakhi' }[p.race] || p.race : p.lash ? 'f' : 'm');

  /* ---------- রেডিমেড বাংলাদেশি চরিত্র ---------- */
  const P = (id, n, o) => ({ id, n, p: { ...B3.CHAR_DEF, ...o } });
  B3.CHAR_PRESETS = [
    P('farmer', ['কৃষক', 'Farmer'], { skin: '#a86e42', top: 'genji', topColor: '#f3efe2', bottom: 'lungi', bottomColor: '#2f6d8c', accent: '#e8e2cf', pattern: 'check', head: 'mathal', headColor: '#d8b06a', neck: 'gamcha', beard: 'mustache', shoe: 'bare' }),
    P('villageWife', ['গ্রামের বধূ', 'Village woman'], { hair: 'bun', top: 'blouse', topColor: '#a3222f', bottom: 'saree', bottomColor: '#d6432f', accent: '#f5cf5b', pattern: 'jamdani', tip: true, lash: true, build: 0.92, height: 0.96 }),
    P('boy', ['গ্রামের ছেলে', 'Village boy'], { age: 'child', top: 'tshirt', topColor: '#f2a93b', bottom: 'half', bottomColor: '#2f6b4f', shoe: 'bare', hair: 'spiky' }),
    P('girl', ['ছোট মেয়ে', 'Little girl'], { age: 'child', hair: 'braids', top: 'tshirt', topColor: '#ef6f8f', bottom: 'skirt', bottomColor: '#ef6f8f', accent: '#ffffff', pattern: 'dots', lash: true, shoe: 'shoe', build: 0.92 }),
    P('studentBoy', ['স্কুলছাত্র', 'School boy'], { age: 'child', hair: 'side', top: 'shirt', topColor: '#ffffff', bottom: 'pant', bottomColor: '#24406e', neck: 'bag', neckColor: '#c23b3b', shoe: 'shoe' }),
    P('studentGirl', ['স্কুলছাত্রী', 'School girl'], { age: 'child', hair: 'braids', top: 'kameez', topColor: '#ffffff', bottom: 'pajama', bottomColor: '#ffffff', accent: '#24406e', neck: 'orna', neckColor: '#24406e', lash: true, shoe: 'shoe', build: 0.92 }),
    P('hujur', ['হুজুর', 'Hujur'], { top: 'panjabi', topColor: '#fbfaf5', bottom: 'pajama', bottomColor: '#fbfaf5', head: 'tupi', headColor: '#ffffff', beard: 'long' }),
    P('madrasaBoy', ['মাদ্রাসার ছাত্র', 'Madrasa boy'], { age: 'child', top: 'panjabi', topColor: '#e9f2ec', bottom: 'pajama', bottomColor: '#e9f2ec', head: 'tupi', headColor: '#ffffff', hand2: 'book' }),
    P('hijabGirl', ['হিজাবি মেয়ে', 'Girl in hijab'], { age: 'teen', hair: 'none', top: 'kameez', topColor: '#5b7f6b', bottom: 'pajama', bottomColor: '#eee6d6', accent: '#e9d9a8', pattern: 'flower', head: 'hijab', headColor: '#e9c8b4', lash: true, build: 0.92, shoe: 'shoe' }),
    P('borka', ['বোরকা পরা নারী', 'Woman in borka'], { hair: 'none', top: 'borka', topColor: '#23232c', bottom: 'skirt', bottomColor: '#23232c', head: 'hijab', headColor: '#23232c', lash: true, height: 0.96, shoe: 'shoe' }),
    P('teacher', ['শিক্ষক', 'Teacher'], { hair: 'side', top: 'shirt', topColor: '#e7eef5', bottom: 'pant', bottomColor: '#4a3b31', glasses: 'round', neck: 'tie', neckColor: '#8c1c2b', shoe: 'shoe', hand2: 'book' }),
    P('madam', ['শিক্ষিকা', 'Lady teacher'], { hair: 'bun', top: 'blouse', topColor: '#7a2f5f', bottom: 'saree', bottomColor: '#3f8f86', accent: '#f1d58a', pattern: 'dots', glasses: 'round', tip: true, lash: true, build: 0.92 }),
    P('grandpa', ['দাদু', 'Grandpa'], { age: 'old', hair: 'bald', hairColor: '#ececec', beard: 'long', top: 'panjabi', topColor: '#d9c7a3', bottom: 'lungi', bottomColor: '#5f7da8', accent: '#e6ecf5', pattern: 'check', glasses: 'round', hand: 'stick' }),
    P('grandma', ['দাদি', 'Grandma'], { age: 'old', hair: 'bun', hairColor: '#ececec', top: 'blouse', topColor: '#ffffff', bottom: 'saree', bottomColor: '#f4f1e8', accent: '#38558c', head: 'ghomta', headColor: '#f4f1e8', glasses: 'round', lash: true }),
    P('baul', ['বাউল', 'Baul singer'], { hair: 'long', beard: 'long', top: 'panjabi', topColor: '#e98a24', bottom: 'lungi', bottomColor: '#e98a24', accent: '#c65f12', head: 'pagri', headColor: '#e98a24', neck: 'garland', neckColor: '#7a4a24', hand2: 'ektara', shoe: 'bare' }),
    P('fighter', ['মুক্তিযোদ্ধা', 'Freedom fighter'], { skin: '#a86e42', top: 'genji', topColor: '#d9d3bd', bottom: 'lungi', bottomColor: '#4c5f3c', accent: '#2d3a24', pattern: 'check', head: 'flag', headColor: '#0a6a4a', hand: 'rifle', beard: 'mustache', shoe: 'bare' }),
    P('boatman', ['মাঝি', 'Boatman'], { skin: '#855230', top: 'bare', bottom: 'lungi', bottomColor: '#7d3b4d', accent: '#efe3cf', pattern: 'check', head: 'gamcha', headColor: '#d6432f', hand: 'boitha', beard: 'short', shoe: 'bare' }),
    P('rickshaw', ['রিকশাচালক', 'Rickshaw puller'], { skin: '#855230', top: 'shirt', topColor: '#7ba05b', bottom: 'lungi', bottomColor: '#3b5fa0', accent: '#e8e2cf', pattern: 'check', neck: 'gamcha', beard: 'mustache' }),
    P('officer', ['অফিসার', 'Officer'], { hair: 'side', top: 'coat', topColor: '#2c3550', bottom: 'pant', bottomColor: '#2c3550', neckColor: '#c43131', shoe: 'shoe' }),
    P('shop', ['দোকানদার', 'Shopkeeper'], { build: 1.35, hair: 'bald', beard: 'mustache', top: 'panjabi', topColor: '#7fb0a6', bottom: 'lungi', bottomColor: '#e7e0cc', accent: '#a34a35', pattern: 'check' }),
    P('bride', ['বউ', 'Bride'], { hair: 'bun', top: 'blouse', topColor: '#b5122a', bottom: 'saree', bottomColor: '#c4162f', accent: '#ffd24a', pattern: 'flower', head: 'ghomta', headColor: '#c4162f', tip: true, lash: true, neck: 'garland', neckColor: '#ffd24a', build: 0.92 }),
    P('groom', ['বর', 'Groom'], { top: 'panjabi', topColor: '#f6e3b0', bottom: 'pajama', bottomColor: '#ffffff', accent: '#b5122a', head: 'pagri', headColor: '#c4162f', neck: 'garland', neckColor: '#ffffff', shoe: 'shoe' }),
    P('dholi', ['ঢুলি', 'Drummer'], { top: 'panjabi', topColor: '#d6432f', bottom: 'pajama', bottomColor: '#ffffff', head: 'gamcha', headColor: '#f5cf5b', dhol: true }),
    P('boishakhi', ['বৈশাখী মেয়ে', 'Boishakhi girl'], { age: 'teen', hair: 'long', top: 'blouse', topColor: '#d3202f', bottom: 'saree', bottomColor: '#fffaf0', accent: '#d3202f', head: 'flower', headColor: '#ff5a5a', tip: true, lash: true, build: 0.9 }),
    P('toddlerBoy', ['২ বছরের খোকা', 'Toddler boy (2)'], { years: 2, top: 'genji', topColor: '#ffe08a', bottom: 'half', bottomColor: '#4a9bd1', shoe: 'bare', hair: 'short', build: 1.12 }),
    P('toddlerGirl', ['৩ বছরের খুকি', 'Toddler girl (3)'], { years: 3, hair: 'braids', top: 'tshirt', topColor: '#f7b5c9', bottom: 'skirt', bottomColor: '#e8637f', accent: '#ffffff', pattern: 'dots', lash: true, shoe: 'bare', build: 1.08 }),
    P('kid6', ['৬ বছরের ছেলে', 'Boy (6)'], { years: 6, hair: 'curly', top: 'tshirt', topColor: '#e8443a', bottom: 'half', bottomColor: '#2f4a7a', accent: '#ffffff', pattern: 'stripe', hand: 'balloon' }),
    P('teenBoy', ['কিশোর (১৪)', 'Teen boy (14)'], { years: 14, hair: 'side', top: 'tshirt', topColor: '#2f8f6b', bottom: 'pant', bottomColor: '#2f3a52', shoe: 'shoe', build: 0.92 }),
    P('uncle', ['চাচা (৫০)', 'Uncle (50)'], { years: 50, build: 1.2, beard: 'mustache', top: 'shirt', topColor: '#8fb3c9', bottom: 'lungi', bottomColor: '#6d4a7a', accent: '#e8dcc0', pattern: 'check', neck: 'gamcha', neckColor: '#c9402f' }),
    P('aunt', ['চাচি (৫২)', 'Aunt (52)'], { years: 52, build: 1.12, hair: 'bun', top: 'blouse', topColor: '#2f5d50', bottom: 'saree', bottomColor: '#4f9a80', accent: '#f2d27a', head: 'ghomta', headColor: '#4f9a80', lash: true, height: 0.96 }),
    P('old100m', ['১০০ বছরের বুড়ো', 'Old man (100)'], { years: 100, build: 0.85, hair: 'bald', hairColor: '#f4f4f4', beard: 'long', top: 'panjabi', topColor: '#ffffff', bottom: 'lungi', bottomColor: '#8a9a7a', accent: '#eef0e4', pattern: 'check', head: 'tupi', headColor: '#ffffff', glasses: 'round', hand: 'stick' }),
    P('old100f', ['১০০ বছরের বুড়ি', 'Old woman (100)'], { years: 100, build: 0.82, hair: 'bun', hairColor: '#f4f4f4', top: 'blouse', topColor: '#e9e4d6', bottom: 'saree', bottomColor: '#fbfaf4', accent: '#8a8f98', head: 'ghomta', headColor: '#fbfaf4', glasses: 'round', lash: true, hand: 'stick' })
  ];

  /* ---------- মুখ আঁকা (ঠোঁট, দাঁত, গাল) ---------- */
  function faceCanvas(old, sh) {
    const mw = 1 + 0.4 * sh('mouthW'), my = -26 * sh('mouthY'), lt = 1 + 0.6 * sh('lipT');
    const tex = K.canvas(256, 176, () => { }, true);
    const m = new T3.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    let last = '';
    const draw = (s, o, bl, lip, lp) => {
      s = Math.round(s * 12) / 12; o = Math.round(o * 20) / 20; bl = Math.round(bl * 8) / 8; const wd = lp ? Math.round(lp.w * lp.on * 8) / 8 : 0, pr = lp && lp.c > 0.5 ? 1 : 0, tth = lp && lp.f > 0.5 ? 1 : 0, rn = Math.max(0, -wd); s *= 1 - 0.75 * rn;
      const key = [s, o, bl, wd, pr, tth].join('|'); if (key === last) return; last = key;
      const x = tex.image.getContext('2d'); x.clearRect(0, 0, 256, 176);
      for (const cx of [38, 218]) {
        const g = x.createRadialGradient(cx, 48, 2, cx, 48, 32);
        g.addColorStop(0, `rgba(235,80,80,${0.5 * bl})`); g.addColorStop(1, 'rgba(235,80,80,0)');
        x.fillStyle = g; x.fillRect(cx - 34, 12, 68, 72);
      }
      if (old > 0) { x.strokeStyle = `rgba(60,25,10,${0.42 * old})`; x.lineWidth = 3.2; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128 + s * 30, 44); x.quadraticCurveTo(128 + s * 62, 62, 128 + s * 58, 100); x.stroke(); for (const d of [0, 11]) { x.beginPath(); x.moveTo(128 + s * (78 + d), 66 + d); x.quadraticCurveTo(128 + s * (86 + d), 84 + d, 128 + s * (76 + d), 104); x.stroke(); } } } // বয়সের ভাঁজ
      const w = (34 - o * 9 + Math.max(0, s) * 9 + (wd > 0 ? 8 * wd : 17 * wd)) * mw, cy = 88 + my, k = s * 20;
      const L = [128 - w, cy - k * 0.45], R = [128 + w, cy - k * 0.45];
      x.lineCap = x.lineJoin = 'round';
      if (o < 0.09) {
        x.strokeStyle = lip; x.lineWidth = (6.5 + 3 * pr + 5 * rn) * lt; x.beginPath(); x.moveTo(...L); x.quadraticCurveTo(128, cy + k * 1.25 * (1 - 0.4 * pr), ...R); x.stroke(); if (tth) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(128 - w * 0.55, cy + k * 0.4 - 5, w * 1.1, 10, 4); x.fill(); }
      } else {
        const h = 10 + o * 46;
        const path = () => { x.beginPath(); x.moveTo(...L); x.quadraticCurveTo(128, cy + k * 0.35 - o * 12, ...R); x.bezierCurveTo(R[0] - 2, cy + h * 0.95 + k * 0.3, L[0] + 2, cy + h * 0.95 + k * 0.3, ...L); x.closePath(); };
        path(); x.fillStyle = '#5a1420'; x.fill(); x.save(); path(); x.clip();
        x.fillStyle = '#e8717c'; x.beginPath(); x.ellipse(128, cy + h * 0.72 + k * 0.2, w * 0.62, h * 0.3, 0, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.roundRect(128 - w * 0.76, cy - 26 - o * 4, w * 1.52, 25 + o * 9 + k * 0.1, 7); x.fill(); x.restore();
        x.strokeStyle = lip; x.lineWidth = 4 * lt; path(); x.stroke();
      }
      tex.needsUpdate = true;
    };
    return { m, draw };
  }
  const faceGeo = new T3.SphereGeometry(HR * 1.012, 24, 14, PI / 2 - 0.72, 1.44, PI / 2 - 0.02, 0.95);

  // সামনে গোল ফাঁকওয়ালা খোল (হিজাব, চুল, ঘোমটা)
  const shell = (r, hole, tilt, c, seg = 32) => {
    const m = K.mk(K.geo(`h${r},${hole},${seg}`, () => { const g = new T3.SphereGeometry(r, seg, 20, 0, PI * 2, hole, PI - hole); g.rotateX(PI / 2); return g; }), mat(c, { ds: 1 }));
    m.rotation.x = tilt; return m;
  };

  // খোলের ফাঁকের কিনারায় মোটা পাড়
  const rim = (r, hole, tilt, c) => G(tor(r * Math.sin(hole), 0.0125, c, PI * 2, 48).at(0, 0, r * Math.cos(hole))).rot(tilt, 0, 0);

  function buildHair(p) {
    const c = p.hairColor, g = G();
    if (p.hair === 'none' || p.head === 'hijab') return g;
    if (X.hair[p.hair]) { X.hair[p.hair].f(g, p, () => g.add(shell(HR * 1.07, 1.28, 0.62, c))); return g; }
    g.add(B3.LOOKS.hair(p));
    return g;
  }

  function buildHeadwear(p) {
    const c = p.headColor, g = G();
    if (X.head[p.head]) X.head[p.head].f(g, p);
    switch (p.head) {
      case 'tupi': g.add(lathe([[0.3, -0.06], [0.297, 0.02], [0.27, 0.13], [0.17, 0.168], [0, 0.175]], c, 28).at(0, 0.25, -0.035).rot(-0.14, 0, 0)); g.add(tor(0.293, 0.012, '#d8d2c0').at(0, 0.23, -0.03).rot(PI / 2 - 0.14, 0, 0)); break;
      case 'hijab': g.add(shell(HR * 1.1, 0.98, 0.05, c, 48), rim(HR * 1.1, 0.98, 0.05, c)); g.add(lathe([[0.12, 0.05], [0.2, 0], [0.29, -0.1], [0.33, -0.22], [0.3, -0.24]], mat(c, { ds: 1 }), 28).at(0, -0.27, 0).sc(1, 1, 0.82)); g.add(sph(0.022, '#f5cf5b', 10).at(0.17, -0.27, 0.22)); break;
      case 'ghomta': g.add(shell(HR * 1.17, 1.12, 0.25, c, 48), rim(HR * 1.17, 1.12, 0.25, p.accent)); g.add(cap(0.2, 0.3, c, 16).at(0, -0.3, -0.2).sc(1.35, 1, 0.55)); break;
      case 'mathal': g.add(cone(0.56, 0.3, c, 28).at(0, 0.36, 0)); for (let i = 1; i < 4; i++) g.add(tor(0.14 * i, 0.009, '#9c7436').at(0, 0.51 - i * 0.075, 0).rot(PI / 2, 0, 0)); g.add(sph(0.035, '#9c7436', 8).at(0, 0.51, 0)); break;
      case 'gamcha': g.add(tor(0.31, 0.055, mat(c)).at(0, 0.16, -0.02).rot(PI / 2 - 0.18, 0, 0).sc(1.03, 1.03, 1)); g.add(ribbon([[0.05, 0.14, -0.36, 0.05, 0, 0], [0.09, 0, -0.42, 0.06, 0, 0], [0.12, -0.15, -0.4, 0.07, 0, 0]], c)); break;
      case 'flag': g.add(lathe([[0.348, 0.05], [0.352, 0], [0.348, -0.05]], mat(c, { ds: 1 }), 32).at(0, 0.15, -0.012).rot(-0.16, 0, 0)); g.add(sph(0.042, '#e8283a', 14).at(0, 0.175, 0.325).sc(1, 1, 0.4).rot(-0.45, 0, 0)); g.add(ribbon([[0.02, 0.1, -0.35, 0, 0.04, 0], [0.12, 0.02, -0.42, 0, 0.045, 0], [0.2, -0.1, -0.42, 0, 0.045, 0]], c)); break;
      case 'pagri': for (let i = 0; i < 4; i++) g.add(tor(0.3 - i * 0.045, 0.075, c).at(0, 0.18 + i * 0.062, -0.02).rot(PI / 2 - 0.2 + (i % 2) * 0.12, 0.05 * (i % 2 ? 1 : -1), 0)); g.add(sph(0.18, c).at(0, 0.33, -0.03).sc(1, 0.7, 1)); g.add(ribbon([[0.05, 0.2, -0.34, 0.06, 0, 0], [0.09, 0, -0.42, 0.07, 0, 0], [0.1, -0.25, -0.38, 0.08, 0, 0]], c)); break;
      case 'cap': { const d = B3.shade(c, 0.82); g.add(G(lathe([[0.352, -0.03], [0.362, 0.02], [0.355, 0.1], [0.31, 0.19], [0.21, 0.255], [0.1, 0.28], [0, 0.285]], c, 40), tor(0.354, 0.011, d, PI * 2, 40).at(0, -0.025, 0).rot(PI / 2, 0, 0), sph(0.022, d, 10).at(0, 0.285, 0).sc(1, 0.6, 1), K.mk(LK.grid(24, 8, (u, v) => { const a = (u - 0.5) * 2.1, r = 0.34 + 0.2 * Math.sqrt(Math.max(0, 1 - (a / 1.05) ** 2)) * v; return [Math.sin(a) * r, -0.022 - 0.16 * Math.sin(a) ** 2 * v - 0.03 * v, Math.cos(a) * r]; }), mat(d, { ds: 1 }))).at(0, 0.155, -0.015).rot(-0.12, 0, 0)); break; }
      case 'flower': for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25; g.add(sph(0.05, i % 2 ? c : '#fff4d6', 10).at(Math.sin(a) * 0.35, 0.21 + Math.cos(a) * 0.045, Math.cos(a) * 0.29)); } break;
      case 'crown': g.add(cyl(0.24, 0.23, 0.1, mat(c, { metal: 0.5, rough: 0.35 }), 20, false).at(0, 0.33, 0)); for (let i = 0; i < 8; i++) g.add(cone(0.05, 0.13, mat(c, { metal: 0.5, rough: 0.35 }), 6).at(Math.cos(i * PI / 4) * 0.215, 0.43, Math.sin(i * PI / 4) * 0.215)); break;
    }
    return g;
  }

  /* হাতের জিনিস */
  const flagTex = () => K.geo('flagmat', () => new T3.MeshStandardMaterial({ side: T3.DoubleSide, roughness: 0.9, map: K.canvas(250, 150, (x) => { x.fillStyle = '#006a4e'; x.fillRect(0, 0, 250, 150); x.fillStyle = '#f42a41'; x.beginPath(); x.arc(112.5, 75, 50, 0, 7); x.fill(); }) }));
  B3.flagCloth = (w) => { // ঢেউ খেলানো পতাকা
    const g = new T3.PlaneGeometry(w, w * 0.6, 14, 5); g.translate(w / 2, 0, 0);
    const m = new T3.Mesh(g, flagTex()); m.castShadow = true; m.userData.keep = true; m.userData.flag = Float32Array.from(g.attributes.position.array); m.name = 'flag';
    return m;
  };
  B3.waveFlag = (m, t) => {
    const a = m.geometry.attributes.position, r = m.userData.flag;
    for (let i = 0; i < a.count; i++) { const x = r[i * 3]; a.array[i * 3 + 2] = Math.sin(x * 5 - t * 6) * 0.09 * x / (0.6 + x * 0.35); a.array[i * 3 + 1] = r[i * 3 + 1] + Math.sin(x * 3 - t * 4) * 0.03 * x; }
    a.needsUpdate = true; m.geometry.computeVertexNormals();
  };
  B3.handItem = (id, c) => handItem(id, c);
  function handItem(id, c) {
    const wood = '#8a5a30', g = G();
    if (X.hand[id]) X.hand[id].f(g);
    switch (id) {
      case 'book': g.add(box(0.2, 0.26, 0.045, '#b8322a'), box(0.185, 0.245, 0.05, '#fdf8e8').at(0.012, 0, 0)); g.at(0, -0.09, 0.07).rot(-1.1, 0, 0); break;
      case 'flag': g.add(cyl(0.012, 0.012, 0.9, wood, 8).at(0, 0.32, 0), B3.flagCloth(0.5).at(0, 0.61, 0)); g.at(0, -0.03, 0.03).rot(1.35, 0, 0); break;
      case 'phone': g.add(box(0.075, 0.15, 0.016, '#15171c'), box(0.066, 0.13, 0.018, mat('#7fd0ff', { glow: 0.4 })).at(0, 0, 0.001)); g.at(0, -0.06, 0.04); break;
      case 'mic': g.add(cyl(0.02, 0.015, 0.16, '#22252b', 10), sph(0.036, '#9aa0a8', 12).at(0, 0.1, 0)); g.at(0, -0.03, 0.05).rot(1.2, 0, 0); g.userData.upright = 'up'; break;
      case 'stick': g.add(cyl(0.017, 0.014, 0.86, wood, 8).at(0, -0.33, 0), tor(0.05, 0.016, wood, PI).at(0.05, 0.1, 0)); g.at(0, -0.02, 0.03); break;
      case 'kodal': g.add(cyl(0.017, 0.017, 0.95, wood, 8).at(0, 0.18, 0), box(0.2, 0.025, 0.24, '#6d747c').at(0, 0.64, 0.11).rot(0.35, 0, 0)); g.at(0, -0.02, 0.02).rot(1.45, 0, 0); break;
      case 'kaste': g.add(cyl(0.016, 0.018, 0.13, wood, 8), tor(0.12, 0.013, '#9aa3ab', PI * 1.1, 18).at(-0.12, 0.08, 0)); g.at(0, -0.03, 0.05).rot(1.3, 0, 0); break;
      case 'pen': g.add(cyl(0.012, 0.006, 0.15, '#ffffff', 8)); g.at(0, -0.06, 0.04).rot(0.4, 0, 0); break;
      case 'umbrella': g.add(cyl(0.012, 0.012, 1.05, '#444', 8).at(0, 0.42, 0)); g.add(K.mk(new T3.ConeGeometry(0.72, 0.3, 10, 1, true), mat('#1f2430', { ds: 1 })).at(0, 0.88, 0)); g.at(0, -0.02, 0.03).rot(1.55, 0, 0); break;
      case 'flower': for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.035, y = 0.17 + (i % 2) * 0.05; g.add(cyl(0.006, 0.006, 0.24, '#3f7d3a', 5).at(x * 0.5, y - 0.12, 0).rot(0, 0, -x * 2), sph(0.036, ['#e8283a', '#ffffff', '#f5b82e', '#ff7a9a', '#ffffff'][i], 10).at(x, y, 0)); } g.at(0, -0.03, 0.03).rot(1.1, 0, 0); break;
      case 'balloon': ['#e8443a', '#f4b942', '#3a9bd8'].forEach((q, i) => { const x = (i - 1) * 0.19, y = 1.28 + (i % 2) * 0.16; g.add(sph(0.14, mat(q, { rough: 0.3 }), 18).at(x, y, 0).sc(1, 1.18, 1), tube([[0, 0, 0], [x * 0.4, y * 0.5, 0], [x, y - 0.16, 0]], 0.004, '#eee', 8, 4)); }); g.at(0, -0.03, 0.02); g.userData.upright = true; break;
      case 'boitha': g.add(cyl(0.017, 0.017, 1.25, wood, 8).at(0, -0.2, 0), box(0.13, 0.4, 0.02, '#a87242').at(0, -0.95, 0)); g.at(0, 0, 0.03).rot(0.25, 0, 0); break;
      case 'rifle': g.add(box(0.035, 0.07, 0.34, '#6b4223').at(0, -0.02, -0.18), box(0.03, 0.045, 0.3, '#6b4223').at(0, 0, 0.1), cyl(0.011, 0.011, 0.62, '#2b2e33', 8).at(0, 0.025, 0.33).rot(PI / 2, 0, 0)); g.at(0, -0.06, 0.04).rot(0.9, 0, 0); break;
      case 'bag': g.add(box(0.24, 0.26, 0.12, '#d9b45a').at(0, -0.24, 0), tor(0.07, 0.01, '#8a6a22', PI).at(0, -0.11, 0)); for (let i = 0; i < 3; i++) g.add(cone(0.035, 0.2, '#4f9a3f', 6).at(-0.06 + i * 0.06, -0.06, 0)); g.at(0, -0.03, 0); break;
      case 'ektara': g.add(sph(0.09, '#a8692e', 16).sc(1, 0.85, 1), cyl(0.083, 0.083, 0.012, '#ead9b0', 16).at(0, 0.05, 0)); for (const s of [-1, 1]) g.add(tube([[s * 0.085, 0.02, 0], [s * 0.07, 0.25, 0], [0, 0.52, 0]], 0.011, '#c99a52', 10, 6)); g.add(cyl(0.0025, 0.0025, 0.48, '#eee', 4).at(0, 0.28, 0), cyl(0.02, 0.02, 0.09, wood, 8).at(0, 0.54, 0)); g.at(0, -0.06, 0.03).rot(PI - 0.15, 0, 0); break;
      case 'kolsi': g.add(lathe([[0, -0.16], [0.1, -0.15], [0.165, -0.04], [0.15, 0.06], [0.06, 0.12], [0.05, 0.15], [0.085, 0.18], [0.07, 0.18], [0.035, 0.15]], '#b5613a', 22)); g.at(0.02, -0.05, 0.12); break;
    }
    return g;
  }

  /* ---------- লুঙ্গি, শাড়ি, পাঞ্জাবির ঝুল: পায়ের সাথে নড়ে ---------- */
  const TH0 = 0.3, HX = 0.088;
  function skirt(len, r0, r1, material, topY = 0.05, th = TH0, pleat = 0, slit = 0) { // slit: দুই পাশে কাটা
    const TH = th, R = pleat ? 14 : 9, S = pleat ? 72 : 28, pos = [], uv = [], idx = [];
    for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) {
      const k = i / R, a0 = (j / S) * PI * 2, sg = Math.sin(a0) > 0 ? PI / 2 : PI * 1.5, da = a0 - sg, sk = slit ? B3.smooth((k - 0.4) / 0.6) * Math.exp(-((da / 0.5) ** 2)) : 0, a = a0 + Math.sign(da || 1) * 0.1 * sk, r = (1 + 0.05 * sk) * B3.lerp(r0, r1, Math.pow(k, 0.8)) * (1 + (pleat ? pleat * k * (0.35 + 0.65 * Math.max(0, Math.cos(a))) * Math.sin(a * 18) + 0.03 * k * Math.sin(a * 5) : k > 0.5 ? 0.035 * Math.sin(a * 7) * (k - 0.5) * 2 : 0));
      pos.push(Math.sin(a) * r, topY - k * (len + topY), Math.cos(a) * r * 0.84);
      uv.push(j / S, 1 - k);
      if (i < R && j < S && !(slit && k > 0.42 && (j === S / 4 || j === S * 3 / 4))) { const p = i * (S + 1) + j; idx.push(p, p + S + 1, p + 1, p + 1, p + S + 1, p + S + 2); }
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T3.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.userData.keep = true; m.frustumCulled = false;
    const rest = Float32Array.from(pos);
    m.userData.deform = (q) => {
      const out = g.attributes.position.array, n = rest.length / 3;
      for (let i = 0; i < n; i++) {
        const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], d = Math.max(0, -y);
        const w = B3.smooth((x + 0.13) / 0.26); let fx = 0, fy = 0, fz = 0;
        for (const [side, f, o, k, ww] of [[1, q.Lf, q.Lo, q.Lk, w], [-1, q.Rf, q.Ro, q.Rk, 1 - w]]) {
          if (ww <= 0) continue;
          const kb = B3.smooth((d - TH + 0.1) / 0.2), a1 = f * B3.smooth(d / 0.12), a2 = f - k * kb; // হাঁটুর কাছে নরম ভাঁজ
          const d1 = Math.min(d, TH), d2 = d - d1;
          const cy = -d1 * Math.cos(a1) - d2 * Math.cos(f - k), cz = d1 * Math.sin(a1) + d2 * Math.sin(f - k);
          const a = d < TH - 0.1 ? a1 : a2;
          const py = (y > 0 ? y : cy) + z * Math.sin(a), pz = cz + z * Math.cos(a), px = x + side * Math.sin(o) * d;
          fx += px * ww; fy += py * ww; fz += pz * ww;
        }
        out[i * 3] = fx; out[i * 3 + 1] = fy; out[i * 3 + 2] = fz;
      }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    };
    return m;
  }

  /* ---------- পুরো চরিত্র ---------- */
  const L0 = B3.lerp;
  B3.buildCharacter = (par) => {
    if (par.src && B3.buildUploaded) return B3.buildUploaded(par); // নিজের আপলোড করা চরিত্র (upchar.js)
    const p = { ...B3.CHAR_DEF, ...par }; if (B3.Human && B3.Human.on(p)) { const r = B3.Human.build(par, p); if (r) return r; }
    const rd = X.race[p.race], up = (rd && rd.eyeUp) || 0, limb = p.topSkin ? p.topColor : p.skin; if (p.topSkin) p.top = 'bare'; // পাখির গা পালকের রঙে
    const TP = p.top, BT = p.bottom, NB = { fullshirt: 'shirt', fatua: 'tshirt', sweater: 'tshirt', hoodie: 'tshirt', frock: 'tshirt' }[TP], long2 = ['fullshirt', 'sweater', 'hoodie'].includes(TP); if (NB) p.top = NB; p.bottom = { salwar: 'pajama', kuchi: 'pajama', jeans: 'pant', ghagra: 'skirt' }[BT] || BT;
    const skin = p.skin, root = new T3.Group(), rig = {};
    const FM = B3.FILM, film = FM && p.look !== 'old' && p.race !== 'robot', bn = p.style === 'bangali' || film, st = p.style === 'golpo' || bn, pup = st && !bn, fem = p.lash, /* pup: পুতুলের মতো জোড়া হাত-পা (গল্পের ধাঁচ) */ SC = st && (!rd || ['rakshas', 'khokkos', 'byangoma', 'kolagachh', 'sheora'].includes(p.race)); // SC: খোদাই করা মুখ
    const sh = B3.shapeOf(p), years = B3.yearsOf(p), A = B3.ageShape(p), LL = (st ? 1 + 0.36 * B3.smooth((years - 3) / 13) : 1) * (1 + 0.28 * sh('legL')), tall = st || LL !== 1, TL = TH0 * LL, AK = 1 + 0.25 * sh('armL'), SX = (st ? (fem ? 0.142 : 0.172) : 0.172) * (1 + 0.17 * sh('shoulder')), royal = st && (/mukut|tikli|crown/.test(p.head) || ['haar', 'cape'].includes(p.neck));
    const gm = mat('#f0b93a', { metal: 0.85, rough: 0.28 }), wrinkle = B3.smooth((years - 52) / 30);
    if (p.years && !p.dye && years > 42) p.hairColor = '#' + new T3.Color(p.hairColor).lerp(new T3.Color('#efefef'), B3.smooth((years - 42) / 28)).getHexString();
    const body = live(G(), 'body'), hips = live(G(), 'hips').at(0, 0.62 * LL, 0), spine = live(G(), 'spine'), HK = 1 + 0.28 * sh('headS'), HS = (st ? (film && SC ? 0.665 : bn ? 0.575 : SC ? 0.53 : 0.62) * (1 + (A[1] - 1) * (film && SC ? 1.5 : 0.9)) : A[1]) * HK, HY = (st ? 0.51 + (SC ? 0.355 : 0.3) * HS : 0.745 + 0.3 * A[1] * (HK - 1)) + 0.055 * sh('neckL'), head = live(G(), 'head').at(0, HY, 0.012);
    body.scale.setScalar(A[0] * p.height); head.scale.setScalar(HS);
    root.add(body); body.add(hips); hips.add(spine); spine.add(head);
    const b = p.build, bw = Math.pow(b, 0.9);

    /* ধড় */
    const patTop = p.pattern !== 'plain' && ['kameez', 'panjabi', 'tshirt'].includes(p.top) && !['lungi'].includes(p.bottom);
    const bareTop = p.top === 'bare';
    const topMat = bareTop ? mat(limb) : st && (royal || patTop) ? K.zari(royal && p.pattern === 'plain' ? 'dots' : p.pattern, p.topColor, p.accent, false) : patTop ? K.cloth(p.pattern, p.topColor, p.accent, false) : mat(p.topColor);
    const waist = p.lash ? 0.145 : 0.16;
    const FO = { fem, years, bare: bareTop, seed: B3.charSeed(par) }, hands = {}; const kj = film && B3.KAAJ && p.top === 'panjabi' && p.work === 'naksha' && !royal && !patTop; if (film) { spine.add(FM.torso(kj ? B3.KAAJ.torso(p.topColor, p.workColor || '#3f8f6a', years < 13, !!fem) : topMat, FO).sc(bw, 1, 0.78 * b)); } else if (st) { spine.add(lathe(fem ? [[0, -0.06], [0.15, -0.05], [0.17, -0.01], [0.15, 0.06], [0.119, 0.145], [0.126, 0.2], [0.148, 0.27], [0.146, 0.325], [0.105, 0.395], [0.05, 0.432], [0, 0.435]] : [[0, -0.05], [0.142, -0.04], [0.15, 0.02], [0.146, 0.11], [0.172, 0.23], [0.186, 0.315], [0.165, 0.375], [0.1, 0.42], [0.05, 0.44], [0, 0.44]], topMat, 36).sc(bw, 1, 0.76 * b)); if (bn) { if (fem && years > 17) spine.add(sph(0.1, topMat, 24).at(0, 0.268, 0.034 * b).sc(1.26 * bw, 0.86, 0.84)); } else if (fem && years > 13 && years < 65) for (const s of [-1, 1]) spine.add(sph(0.066, topMat, 18).at(s * 0.058 * bw, 0.272, 0.066 * b).sc(1, 0.95, 0.85)); } else { const fat = Math.max(0, b - 1.1) * 0.13; spine.add(lathe([[0, -0.045], [0.15, -0.035], [0.166, 0.01], [0.166 + fat * 0.8, 0.06], [waist + fat, 0.13], [0.166 + fat * 0.6, 0.21], [0.172, 0.29], [0.16, 0.355], [0.118, 0.408], [0.062, 0.432], [0, 0.434]], topMat, 36).sc(bw, 1, 0.82 * b)); }
    if (b > 1.15 && st) spine.add(sph(0.165, topMat, 28).at(0, 0.115, 0.022 * b).sc(b * 0.94, 1.12, b * 0.8));
    if (st && bareTop && !fem && !rd) for (const s of [-1, 1]) spine.add(sph(0.075, topMat, 18).at(s * 0.072 * bw, 0.285, 0.068 * b).sc(1.1, 0.8, 0.75));
    if (st && p.race === 'rakshas' && bareTop) spine.add([-1, 1].map((s) => sph(0.085, topMat, 18).at(s * 0.08 * bw, 0.3, 0.065 * b).sc(1.25, 0.8, 0.9)));
    if (film) spine.add(FM.neck(mat(skin), fem, years < 13, wrinkle).at(0, 0.41, 0)); else if (st) spine.add(lathe([[0.075, -0.03], [0.056, 0], [0.046, 0.05], [0.047, 0.14], [0, 0.15]], mat(skin, { rough: 0.62 }), 18).at(0, 0.415, 0).sc(fem ? 0.92 : 1.18, 1, fem ? 0.92 : 1.1)); else spine.add(cyl(0.06, 0.068, 0.12, skin, 14).at(0, 0.45, 0));
    const fz = (film ? 0.15 : st ? 0.132 : 0.142) * b;
    if (kj) spine.add(B3.KAAJ.collar(p, fem)); else if (bn && ['shirt', 'coat', 'panjabi'].includes(p.top)) { const cc = p.top === 'coat' ? '#ffffff' : B3.shade(p.topColor, 1.06), q = p.top === 'panjabi'; spine.add(lathe([[0.074, 0.405], [0.079, 0.418], [0.072, q ? 0.456 : 0.448], [0.066, q ? 0.456 : 0.448]], mat(cc, { ds: 1 }), 28).sc(fem ? 0.93 : 1.06, 1, fem ? 0.93 : 1.03)); if (!q) for (const s of [-1, 1]) spine.add(K.ext((s > 0 ? [[0, 0], [0.026, -0.05], [0.05, -0.022], [0.058, 0.03]] : [[0, 0], [-0.058, 0.03], [-0.05, -0.022], [-0.026, -0.05]]), 0.008, cc).at(s * 0.004, 0.41, film ? 0.099 : 0.086).rot(film ? -0.5 : -0.62, 0, 0)); } else if (['shirt', 'coat', 'panjabi'].includes(p.top) && !royal) for (const s of [-1, 1]) spine.add(box(0.075, 0.03, 0.03, p.top === 'coat' ? '#ffffff' : p.topColor).at(s * 0.038, 0.415, 0.075).rot(0.35, 0, -s * 0.5));
    if (p.top === 'shirt' && !st && !['belt', 'epron', 'apron', 'vest', 'tukri'].includes(p.neck)) { const d = B3.shade(p.topColor, 0.86); spine.add(box(0.062, 0.062, 0.008, d).at(0.082 * bw, 0.262, fz * 0.905 + 0.002).rot(-0.06, 0.42, 0), box(0.066, 0.012, 0.011, B3.shade(p.topColor, 0.74)).at(0.082 * bw, 0.291, fz * 0.9 + 0.003).rot(-0.06, 0.42, 0)); } // বুক পকেট
    if (['shirt', 'panjabi'].includes(p.top) && !royal && !kj) for (let i = 0; i < (p.top === 'shirt' ? 4 : 3); i++) spine.add(sph(0.0095, '#6d6a60', 8).at(0, 0.34 - i * 0.075, fz + (i === 0 ? -0.018 : 0.0)));
    const FZ = (y, d = 0) => { const T = [[0.44, 0.07], [0.41, 0.1], [0.38, 0.131], [0.34, 0.15], [0.29, 0.158], [0.2, 0.149], [0.1, 0.13]]; let i = 0; while (i < 5 && y < T[i + 1][0]) i++; const k = B3.clamp((T[i][0] - y) / (T[i][0] - T[i + 1][0]), 0, 1); return B3.lerp(T[i][1], T[i + 1][1], k) * (0.35 + 0.65 * b) + d; }, strip = (L, d, m) => ribbon(L.map(([y, w]) => [0, y, FZ(y, d), w, 0, 0]), m); // জামার গা ধরে টাই
    if (kj) spine.add([0.37, 0.325, 0.28, 0.235, 0.19].map((y) => sph(0.0062, '#f4f1ea', 10).at(0, y, FZ(y, 0.001))));
    if (film && p.top === 'coat') spine.add(strip([[0.405, 0.05], [0.36, 0.044], [0.3, 0.028], [0.24, 0.012], [0.2, 0.001]], 0.006, mat('#ffffff', { ds: 1 })), [-1, 1].map((s) => ribbon([[0.405, 0.058], [0.36, 0.052], [0.3, 0.036], [0.24, 0.018], [0.195, 0.004]].map(([y, w], i) => [s * (w + 0.012), y, FZ(y, 0.009), 0.014 * (i < 4 ? 1 : 0.4), 0.004, 0]), mat(B3.shade(p.topColor, 0.8), { ds: 1 }))));
    if (film && (p.top === 'coat' || p.neck === 'tie')) spine.add(strip([[0.4, 0.013], [0.36, 0.017], [0.29, 0.024], [0.215, 0.03], [0.185, 0.001]], 0.013, mat(p.neckColor, { ds: 1 })), K.ext([[-0.02, 0.014], [0.02, 0.014], [0.012, -0.016], [-0.012, -0.016]], 0.016, p.neckColor).at(0, 0.402, FZ(0.4, 0.004)).rot(-0.5, 0, 0));
    if (p.top === 'coat' && !film) { spine.add(K.ext([[-0.055, 0], [0.055, 0], [0, -0.2]], 0.012, '#ffffff').at(0, 0.395, film ? 0.098 : fz * 0.86).rot(film ? -0.24 : -0.12, 0, 0)); }
    if (!film && (p.top === 'coat' || p.neck === 'tie')) { spine.add(K.ext([[-0.018, 0], [0.018, 0], [0.032, -0.19], [0, -0.225], [-0.032, -0.19]], 0.012, p.neckColor).at(0, 0.395, film ? 0.114 : fz * 0.98 + 0.004).rot(film ? -0.23 : -0.13, 0, 0)); spine.add(sph(0.024, p.neckColor, 10).at(0, 0.395, film ? 0.112 : fz * 0.98)); }
    if (['pant', 'half'].includes(p.bottom)) spine.add(cyl(0.158 * bw, 0.16 * bw, 0.032, '#2b221c', 24).at(0, 0.005, 0).sc(1.06, 1, 0.88));

    /* নিচের পোশাক */
    const skirts = [];
    const isSkirt = ['lungi', 'saree', 'skirt'].includes(p.bottom) || p.top === 'borka';
    const PT = p.botPat || p.pattern, AC = p.botAccent || p.accent, botCloth = (col) => (st ? K.zari(royal && PT === 'plain' ? 'jamdani' : PT, col, AC, true, royal || PT !== 'plain') : PT === 'plain' && p.bottom !== 'saree' ? mat(col, { ds: 1 }) : K.cloth(PT, col, AC, p.bottom !== 'lungi'));
    if (p.bottom === 'dhuti') { // হাঁটু পর্যন্ত ভাঁজ, সামনে কোঁচা
      skirts.push(st ? skirt(0.5 * LL, 0.158 * bw, 0.185 * bw, K.zari('plain', p.bottomColor, p.accent, true, royal), 0.05, TL, 0.075) : skirt(0.37 * LL, 0.168 * bw, 0.198 * bw, mat(p.bottomColor, { ds: 1 }), 0.05, TL));
      const z = 0.145 * bw; if (!(st && p.top === 'panjabi')) for (const [x, w, c, q] of [[0, 0.05, p.accent, 0], [0, 0.036, p.bottomColor, 0.006]]) hips.add(ribbon([[x, 0.03, z + q, w * 0.6, 0, 0], [x, -0.14 * LL, z + 0.035 + q, w, 0, 0.012], [x + 0.01, -0.36 * LL, z + 0.05 + q, w * 1.5, 0, 0.02]], c));
    }
    if (p.bottom === 'lungi') skirts.push(skirt(0.5 * LL, 0.166 * bw, 0.19 * bw, botCloth(p.bottomColor), 0.05, TL));
    else if (p.bottom === 'saree') skirts.push(st ? skirt(0.565 * LL, 0.152 * bw, 0.215 * bw, botCloth(p.bottomColor), 0.06, TL, 0.085) : skirt(0.545 * LL, 0.163 * bw, 0.215 * bw, botCloth(p.bottomColor), 0.05, TL));
    else if (p.top === 'borka') skirts.push(skirt(0.55 * LL, 0.17 * bw, 0.25 * bw, mat(p.topColor, { ds: 1 }), 0.05, TL));
    else if (BT === 'ghagra') skirts.push(skirt(0.53 * LL, 0.165 * bw, 0.29 * bw, botCloth(p.bottomColor), 0.05, TL, st ? 0.05 : 0));
    else if (p.bottom === 'skirt') skirts.push(skirt(0.32 * LL, 0.165 * bw, 0.27 * bw, botCloth(p.bottomColor), 0.05, TL));
    if (kj) skirts.push(skirt(0.31 * LL * (1 + 0.5 * sh('jhul')), 0.15 * bw, 0.2 * bw, B3.KAAJ.skirt(p.topColor, p.workColor || '#3f8f6a'), 0.075, TL, 0.012, 1)); else if (p.top === 'panjabi') skirts.push(st ? skirt(0.31 * LL * (1 + 0.5 * sh('jhul')), 0.163 * bw, 0.228 * bw, royal || patTop ? K.zari(p.pattern === 'plain' ? 'dots' : p.pattern, p.topColor, p.accent) : mat(p.topColor, { ds: 1 }), 0.05, TL, 0.04) : skirt(0.29 * LL, 0.175 * bw, 0.212 * bw, patTop ? topMat : mat(p.topColor, { ds: 1 }), 0.05, TL));
    if (p.top === 'kameez') skirts.push(skirt(0.33 * LL * (1 + 0.5 * sh('jhul')), 0.17 * bw, 0.235 * bw, patTop ? K.cloth(p.pattern, p.topColor, p.accent) : mat(p.topColor, { ds: 1 }), 0.05, TL));
    if (NB) { // ফতুয়া, ফ্রক, সোয়েটার, হুডির নিজের অংশ
      const tm = patTop ? topMat : mat(p.topColor, { ds: 1 }), d = mat(B3.shade(p.topColor, 0.8)), hem = (y, r) => tor(r * bw, 0.013, d, PI * 2, 32).at(0, y, 0).rot(PI / 2, 0, 0).sc(1, 0.82 * (b / bw), 1.6);
      if (TP === 'fatua') { skirts.push(skirt(0.12 * LL, 0.17 * bw, 0.196 * bw, tm, 0.05, TL)); spine.add(ribbon([[0, 0.405, 0.088, 0.016, 0, 0], [0, 0.33, fz + 0.004, 0.017, 0, 0], [0, 0.2, fz + 0.008, 0.015, 0, 0]], p.accent), [0, 1, 2].map((i) => sph(0.009, '#f6efdc', 8).at(0, 0.34 - i * 0.055, fz + 0.012 - (i ? 0 : 0.012))), tor(0.074, 0.011, p.accent, PI * 2, 28).at(0, 0.418, 0).rot(PI / 2, 0, 0)); }
      if (TP === 'frock') { skirts.push(skirt(0.36 * LL, 0.168 * bw, 0.285 * bw, tm, 0.06, TL, st ? 0.05 : 0)); spine.add(tor(0.158 * bw, 0.016, p.accent, PI * 2, 32).at(0, 0.055, 0).rot(PI / 2, 0, 0).sc(1, 0.84 * (b / bw), 1.5), [-1, 1].map((s) => sph(0.032, p.accent, 12).at(s * 0.034, 0.055, -0.14 * b).sc(1.2, 0.8, 0.5)), tor(0.078, 0.012, p.accent, PI * 2, 28).at(0, 0.415, 0).rot(PI / 2, 0, 0)); }
      if (TP === 'sweater') spine.add(hem(0.0, 0.162), tor(0.076, 0.017, d, PI * 2, 28).at(0, 0.418, 0).rot(PI / 2, 0, 0), [0.17, 0.215].map((y) => tor(0.158 * bw, 0.007, p.accent, PI * 2, 36).at(0, y, 0).rot(PI / 2, 0, 0).sc(st ? 1.05 : 1.06, (st ? 0.82 : 0.86) * (b / bw), 1.6)));
      if (TP === 'hoodie') spine.add(hem(0.0, 0.162), tor(0.105, 0.042, tm, PI * 2, 30).at(0, 0.415, -0.028).rot(PI / 2 - 0.35, 0, 0).sc(1.12, 1, 1), sph(0.1, tm, 20).at(0, 0.37, -0.125 * b).sc(1.15, 0.95, 0.6), box(0.17 * bw, 0.082, 0.014, d).at(0, 0.09, fz + 0.002), [-1, 1].map((s) => cyl(0.0055, 0.0055, 0.11, '#ffffff', 6).at(s * 0.036, 0.315, fz + 0.012)));
    }
    if (royal && p.top === 'panjabi') { // সোনার কোমরবন্ধ আর বুকের জরির পাড়
      const z = 0.122 * b; spine.add(tor(0.155 * bw, 0.019, gm, PI * 2, 32).at(0, 0.03, 0).rot(PI / 2, 0, 0).sc(1, 0.8, 1), sph(0.034, '#d3202f', 14).at(0, 0.03, 0.137 * bw).sc(1, 1, 0.5), tor(0.036, 0.008, gm).at(0, 0.03, 0.137 * bw));
      spine.add(ribbon([[0, 0.4, 0.075 * b, 0.02, 0, 0], [0, 0.32, z + 0.022 * b, 0.024, 0, 0], [0, 0.2, z + 0.016 * b, 0.022, 0, 0], [0, 0.06, z + 0.006, 0.02, 0, 0]], mat('#f0b93a', { metal: 0.85, rough: 0.35, ds: 1 })));
    } else if (royal && fem) for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2; spine.add(sph(0.0115, i % 5 ? gm : '#d3202f', 8).at(Math.sin(a) * 0.158 * bw, 0.028 - Math.max(0, Math.cos(a)) * 0.02, Math.cos(a) * 0.127 * bw)); }
    skirts.forEach((s) => hips.add(s)); if (p.bottom === 'lungi') { spine.add(sph(0.04, p.bottomColor, 10).at(0.02, 0.03, fz + 0.005)); }

    /* শাড়ির আঁচল */
    if (p.bottom === 'saree') {
      const m = mat(p.bottomColor, { ds: 1 }), z = (film ? 0.146 : st ? 0.136 : 0.155) * b, path = (d, w, dy) => [
        [-0.15 * bw, 0.02 + dy, 0.05, 0.02 * w, 0.075 * w, 0.02], [-0.05, 0.13 + dy, z + d, 0.045 * w, 0.075 * w, 0], [0.07 * bw, 0.28 + dy, z + d, 0.06 * w, 0.045 * w, 0],
        [0.13 * bw, 0.405 + dy * 0.3, 0.06 + d, 0.07 * w, -0.012, 0], [0.13 * bw, 0.41 + dy * 0.3, -0.06 - d, 0.07 * w, -0.012, 0], [0.12 * bw, 0.25, -z - 0.02 - d, 0.085 * w, 0, 0], [0.11 * bw, 0.02, -z - 0.05 - d, 0.1 * w, 0, 0], [0.11 * bw, -0.25, -z - 0.09 - d, 0.11 * w, 0, 0]];
      if (st) { // লম্বা আঁচল, জরির পাড়
        const lo = -0.12 - 0.3 * LL, zm = mat(p.accent, royal ? { ds: 1, metal: 0.8, rough: 0.38 } : { ds: 1 });
        const pt = (d, w) => [[-0.15 * bw, 0.0, 0.03, 0.01, 0.07 * w, 0.02], [-0.07, 0.1, z + 0.004 + d, 0.04 * w, 0.075 * w, 0], [0.03 * bw, 0.25, z + 0.034 + d, 0.06 * w, 0.055 * w, 0], [0.1 * bw, 0.375, (film ? 0.108 : 0.09) + d, 0.07 * w, 0.01, 0], [0.12 * bw, (film ? 0.452 : 0.44) + d * 0.6, 0, 0.072 * w, -0.008, 0], [0.11 * bw, 0.36, -0.1 - d, 0.085 * w, 0, 0], [0.09 * bw, 0.15, -z - 0.045 - d, 0.1 * w, 0, 0], [0.09 * bw, lo * 0.4, -z - 0.09 - d, 0.115 * w, 0, 0], [0.09 * bw, lo, -z - 0.12 - d, 0.125 * w, 0, 0]];
        spine.add(ribbon(pt(0, 1), zm, 7), ribbon(pt(0.005, 0.84), m, 7));
        if (royal || p.pattern !== 'plain') for (const [k, h] of [[0.72, 0.055], [0.4, 0.012]]) { const y = lo * 0.4 + lo * 0.6 * k, q = -z - 0.09 - 0.03 * k - 0.0085; spine.add(ribbon([[0.09 * bw, y + h, q, 0.1, 0, 0], [0.09 * bw, y - h, q - 0.002, 0.103, 0, 0]], zm)); }
      } else spine.add(ribbon(path(0, 1, 0), p.accent), ribbon(path(0.006, 0.8, 0), m));
    }
    if (p.neck === 'gamcha' || p.neck === 'orna') {
      const c2 = p.neck === 'gamcha' ? K.cloth('check', p.neckColor, '#ffffff') : mat(p.neckColor, { ds: 1 }), L = p.neck === 'gamcha' ? 0.08 : -0.06, z = (film ? 0.168 : 0.155) * b;
      if (p.neck === 'gamcha') spine.add(ribbon(film ? [[-0.095, L, z + 0.012, 0.045, 0, -0.012], [-0.1, 0.18, z + 0.008, 0.045, 0, -0.012], [-0.1, 0.29, z + 0.004, 0.045, 0, -0.016], [-0.098, 0.37, z - 0.032, 0.043, 0, -0.012], [-0.09, 0.432, 0.03, 0.035, 0.014, 0], [0, 0.462, -0.105, 0, 0.05, 0.01], [0.09, 0.432, 0.03, -0.035, 0.014, 0], [0.098, 0.37, z - 0.032, -0.043, 0, -0.012], [0.1, 0.29, z + 0.004, -0.045, 0, -0.016], [0.1, 0.18, z + 0.008, -0.045, 0, -0.012], [0.095, L + 0.05, z + 0.012, -0.045, 0, -0.012]] : [[-0.1, L, z + 0.01, 0.05, 0, 0], [-0.105, 0.28, z + 0.005, 0.05, 0, 0], [-0.1, 0.42, 0.04, 0.035, 0.015, 0], [0, 0.45, -0.1, 0, 0.05, 0.01], [0.1, 0.42, 0.04, -0.035, 0.015, 0], [0.105, 0.28, z + 0.005, -0.05, 0, 0], [0.1, L + 0.05, z + 0.01, -0.05, 0, 0]], c2));
      else spine.add(ribbon([[-0.13, L, -z - 0.05, 0.06, 0, 0], [-0.13, 0.3, -z - 0.01, 0.06, 0, 0], [-0.12, 0.42, -0.02, 0.04, 0.02, 0], [-0.07, 0.31, z + 0.01, 0.02, 0.055, 0], [0, 0.25, z + 0.025, 0, 0.06, 0], [0.07, 0.31, z + 0.01, -0.02, 0.055, 0], [0.12, 0.42, -0.02, -0.04, 0.02, 0], [0.13, 0.3, -z - 0.01, -0.06, 0, 0], [0.13, L, -z - 0.05, -0.06, 0, 0]], c2));
    }
    if (!st && p.lash && p.bottom === 'saree' && !['garland', 'orna'].includes(p.neck) && p.head !== 'hijab') { const N = 16; for (let i = 0; i <= N; i++) { const a = (i / N - 0.5) * 2.3; spine.add(sph(i === N / 2 ? 0.019 : 0.0095, mat('#e8b93c', { metal: 0.7, rough: 0.3 }), 8).at(Math.sin(a) * 0.105, 0.388 - Math.cos(a) * 0.052 + 0.02, 0.052 * b + Math.cos(a) * 0.073 * b)); } } // শাড়ির সাথে সোনার হার
    if (p.neck === 'garland') for (let i = 0; i < 22; i++) { const a = (i / 22) * PI * 2; spine.add(sph(0.024, i % 4 ? p.neckColor : '#f28c28', 8).at(Math.sin(a) * 0.125, 0.3 + Math.cos(a) * -0.115 + 0.01, (Math.cos(a) > -0.2 ? 0.135 * b + 0.022 : -0.02 - Math.cos(a) * 0.03) - (1 - Math.abs(Math.cos(a))) * 0.05)); }
    if (p.neck === 'bag') { spine.add(cap(0.11, 0.13, p.neckColor, 14).at(0, 0.2, -0.22 * b).sc(1.15, 1, 0.72), box(0.15, 0.1, 0.05, '#f2c14e').at(0, 0.13, -0.29 * b)); for (const s of [-1, 1]) spine.add(ribbon([[s * 0.1, 0.1, -0.14, 0.018, 0, 0], [s * 0.11, 0.41, -0.05, 0.02, 0, 0], [s * 0.115, 0.36, 0.11 * b, 0.02, 0, 0], [s * 0.12, 0.2, 0.145 * b, 0.018, 0, 0], [s * 0.15, 0.08, 0.05, 0.018, 0, 0]], p.neckColor)); }
    if (X.neck[p.neck]) X.neck[p.neck].f(spine, p, film ? b * (p.neck === 'namaboli' ? 1.2 : 1.09) : b);
    if (p.dhol) { spine.add(cyl(0.13, 0.13, 0.42, '#a5502b', 20).at(0, 0.04, 0.3 * b).rot(0, 0, PI / 2)); for (const s of [-1, 1]) spine.add(cyl(0.134, 0.134, 0.025, '#f1e4c4', 20).at(s * 0.21, 0.04, 0.3 * b).rot(0, 0, PI / 2)); for (let i = 0; i < 8; i++) { const a = i * PI / 4; spine.add(cyl(0.006, 0.006, 0.42, '#f5cf5b', 4).at(0, 0.04 + Math.cos(a) * 0.134, 0.3 * b + Math.sin(a) * 0.134).rot(0, 0, PI / 2)); } spine.add(ribbon([[-0.18, 0.12, 0.26, 0, 0, 0.02], [-0.1, 0.42, 0.02, 0.02, 0, 0.01], [0.1, 0.42, -0.02, 0.02, 0, 0.01], [0.18, 0.12, 0.26, 0, 0, 0.02]], '#f5cf5b')); }

    /* হাত */
    const longSleeve = long2 || ['panjabi', 'coat', 'borka'].includes(p.top) || (p.top === 'kameez' && p.head === 'hijab');
    const noSleeve = ['genji', 'bare'].includes(p.top);
    for (const s of [1, -1]) {
      const L = s === 1, arm = live(G(), L ? 'armL' : 'armR').at(s * SX * bw, 0.355, 0), fore = live(G(), L ? 'foreL' : 'foreR').at(0, -0.2, 0), hand = live(G(), L ? 'handL' : 'handR').at(0, -0.215, 0);
      arm.rotation.order = 'XZY';
      const sl = noSleeve ? mat(limb) : topMat;
      if (film) { const kd = years < 13, th = (kd ? 0.92 : fem ? 0.88 : 1.06) * (1 - 0.12 * wrinkle) * L0(1, bw, 0.6), bare = noSleeve || !longSleeve, sk = mat(limb), ms = (c) => (c === topMat ? c : c); arm.add(FM.limb((noSleeve ? 0.05 : 0.046) * th, 0.0385 * th, 0.2, noSleeve ? sk : longSleeve ? topMat : sk, { bulge: kd ? [] : [[0.42, 0.24, 0.0055 * th, 0], [0.5, 0.26, 0.004 * th, PI], [0.08, 0.16, 0.005 * th]], fold: 0, seed: FO.seed })); if (!noSleeve) { const bl = p.top === 'blouse', ln = longSleeve ? 0.205 : bl ? 0.105 : 0.125; arm.add(FM.limb(0.0575 * L0(1, th, 0.5), (longSleeve ? 0.052 : 0.064) * L0(1, th, 0.5), ln, topMat, { fold: 0.0034, seed: FO.seed + s * 0.2, capB: false }).at(-s * 0.004, 0, 0)); if (!longSleeve) arm.add(tor(0.0625 * L0(1, th, 0.5), 0.0042, topMat, PI * 2, 26).at(-s * 0.004, -ln, 0).rot(PI / 2, 0, 0)); }
        fore.add(FM.limb(0.0385 * th, 0.0255 * th, 0.195, longSleeve ? topMat : sk, { bulge: [[0.22, 0.24, 0.0065 * th], [0.98, 0.1, 0.002]], flat: 1.12, seed: FO.seed })); if (longSleeve) fore.add(kj && B3.KAAJ.cuff(p, 0.0555 * L0(1, th, 0.5)), FM.limb(0.0515 * L0(1, th, 0.5), (kj ? 0.0535 : 0.0435) * L0(1, th, 0.5), 0.178, topMat, { fold: 0.0032, seed: FO.seed + 0.4 + s * 0.2, capB: false }), !kj && tor(0.043 * L0(1, th, 0.5), 0.0045, topMat, PI * 2, 24).at(0, -0.178, 0).rot(PI / 2, 0, 0)); }
      else { if (pup) arm.add(sph(0.066, sl, 18).at(-s * 0.012, -0.004, 0).sc(1.05, 1, 0.95), cyl(0.06, 0.05, 0.1, sl, 16).at(0, -0.045, 0)); arm.add(sph(0.05, sl, 14), pup ? cap(0.05, 0.15, noSleeve || longSleeve ? sl : limb).at(0, -0.1, 0) : LK.limb(0.05, 0.0455, 0.2, noSleeve || longSleeve ? sl : limb)); if (!pup) arm.add(lathe(noSleeve ? [[0.047, -0.12], [0.052, -0.05], [0.053, 0.01], [0.036, 0.043], [0, 0.052]] : longSleeve ? [[0.04, -0.235], [0.055, -0.21], [0.059, -0.08], [0.0605, -0.02], [0.056, 0.012], [0.044, 0.035], [0.024, 0.049], [0, 0.053]] : [[0.046, -0.09], [0.066, p.top === 'blouse' ? -0.12 : -0.146], [0.073, p.top === 'blouse' ? -0.115 : -0.14], [0.065, -0.05], [0.0625, -0.015], [0.056, 0.014], [0.044, 0.036], [0.024, 0.049], [0, 0.053]], sl, 20).at(-s * 0.006, 0, 0));
      if (pup && !noSleeve && !longSleeve) arm.add(cyl(0.06, 0.071, p.top === 'blouse' ? 0.11 : 0.14, topMat, 16).at(0, -0.07, 0));
      fore.add(pup ? cap(0.045, 0.15, longSleeve ? topMat : limb).at(0, -0.085, 0) : LK.limb(0.045, 0.039, 0.18, longSleeve ? topMat : limb)); if (longSleeve) fore.add(bn ? cyl(0.047, 0.05, 0.17, topMat, 16).at(0, -0.09, 0) : cyl(0.052, 0.063, 0.1, topMat, 14).at(0, -0.13, 0)); }
      if (film && !(rd && rd.claw)) { const hd = FM.hand(s, limb, FO); hands[s] = hd; hand.add(hd); } else { if (bn) hand.add(cap(0.032, 0.03, limb, 14).at(0, 0.012, 0).sc(0.85, 1, 1)); hand.add(st ? sph(0.05, limb, 14).at(0, -0.01, 0).sc(0.55, 1.05, 0.84) : sph(0.058, limb, 14).sc(0.85, 1.05, 0.72), cap(0.019, 0.035, limb, 8).at(-s * 0.03, -0.005, 0.038).rot(-0.5, 0, s * 0.35));
      if (st && !(rd && rd.claw)) for (let i = 0; i < 4; i++) { const l = 0.036 - Math.abs(i - 1.6) * 0.006; hand.add(cap(0.0125, l, limb, 8).at(0, -0.062 - l * 0.3, 0.029 - i * 0.0195).rot(0.06 - i * 0.05, 0, 0), cap(0.0115, l * 0.7, limb, 8).at(-s * 0.007, -0.088 - l * 0.7, 0.03 - i * 0.0205).rot(0, 0, -s * 0.3), fem && !bn ? sph(0.0085, '#c9102c', 6).at(-s * 0.013, -0.1 - l, 0.03 - i * 0.0205) : null); } // আঙুল, আলতা
      else if (!(rd && rd.claw)) for (let i = 0; i < 4; i++) hand.add(cap(0.0152, 0.036 - Math.abs(i - 1.4) * 0.007, limb, 8).at(-s * 0.004, -0.062, 0.031 - i * 0.0205).rot(0.05 - i * 0.045, 0, -s * 0.12)); // চার আঙুল
      else for (let i = 0; i < 3; i++) hand.add(cap(0.0175, 0.03, limb, 8).at(0, -0.058, -0.024 + i * 0.024), rd && rd.claw ? cone(0.013, 0.05, '#2a211c', 6).at(0, -0.108, -0.026 + i * 0.026).rot(PI, 0, 0) : null); }
      if (p.lash && !longSleeve) fore.add(tor(0.047, 0.009, p.accent).at(0, -0.165, 0).rot(PI / 2, 0, 0));
      if (royal && !rd) { // বালা, বাজুবন্ধ
        for (let i = 0; i < (fem ? 5 : 2); i++) fore.add(tor(0.049, i % 2 && fem ? 0.0065 : 0.0085, i % 2 && fem ? (i === 1 ? '#fffaf0' : '#c9102c') : gm).at(0, -0.17 + i * 0.019, 0).rot(PI / 2, 0, 0));
        arm.add(tor(fem || !noSleeve ? 0.062 : 0.056, 0.009, gm).at(0, -0.13, 0).rot(PI / 2, 0, 0), sph(0.017, '#d3202f', 10).at(s * 0.06, -0.13, 0.012));
      } else if (st && fem && p.sindur) for (const [c, y] of [['#fffaf0', -0.165], ['#c9102c', -0.148]]) fore.add(tor(0.049, 0.008, c).at(0, y, 0).rot(PI / 2, 0, 0)); // শাঁখা-পলা
      if (long2 && TP !== 'fullshirt') fore.add(tor(0.05, 0.011, B3.shade(p.topColor, 0.8)).at(0, -0.172, 0).rot(PI / 2, 0, 0));
      if (p.wrist === 'watch' && L) fore.add(tor(0.0465, 0.012, p.wristColor || '#2a1d14').at(0, -0.168, 0).rot(PI / 2, 0, 0).sc(1, 1, 1.2), cyl(0.027, 0.027, 0.014, mat('#d9dde2', { metal: 0.6, rough: 0.3 }), 18).at(s * 0.052, -0.168, 0).rot(0, 0, PI / 2), cyl(0.021, 0.021, 0.016, '#f7f7f2', 18).at(s * 0.053, -0.168, 0).rot(0, 0, PI / 2), box(0.004, 0.015, 0.004, '#20242b').at(s * 0.062, -0.162, 0));
      if (p.wrist === 'churi') for (let i = 0; i < 6; i++) fore.add(tor(0.049 + (longSleeve ? 0.008 : 0), 0.0055, i % 3 === 1 ? '#f0c24a' : p.wristColor || '#b3202a').at(0, -0.176 + i * 0.0125, 0).rot(PI / 2, 0, 0));
      if (p.wrist === 'band') fore.add(cyl(0.05, 0.05, 0.036, p.wristColor || '#b3202a', 18).at(0, -0.165, 0));
      const item = handItem(L ? p.hand2 : p.hand); if (item.children.length) { live(item, L ? 'itemL' : 'itemR'); hand.add(item); if (item.userData.upright) rig['item' + s] = item; }
      if (rd && rd.arm) rd.arm(arm, fore, hand, s, p); fore.add(hand); arm.add(fore); spine.add(arm);
      rig[L ? 'aL' : 'aR'] = arm; rig[L ? 'eL' : 'eR'] = fore;
    }

    /* পা */
    for (const s of [1, -1]) {
      const L = s === 1, leg = live(G()).at(s * HX, 0, 0), shin = live(G()).at(0, -TL, 0), FY = TL - 0.62 * LL + 0.05, lx = (o) => { if (tall) { o.position.y *= LL; o.scale.y *= LL; } return o; };
      const lw = Math.min(1.25, bw), bc = BT === 'jeans' ? K.denim(p.bottomColor) : p.botPat && p.botPat !== 'plain' && ['pant', 'half', 'pajama'].includes(p.bottom) ? K.legCloth(p.botPat, p.bottomColor, AC) : p.bottomColor, thighC = isSkirt ? skin : bc, shinC = ['pant', 'pajama', 'dhuti'].includes(p.bottom) ? bc : limb;
      const wide = BT === 'salwar' ? 1.36 : p.bottom === 'pajama' || p.bottom === 'dhuti' ? 1.12 : 1;
      const pc = shinC === bc && !isSkirt, kr = (pc ? 0.069 : 0.057) * wide; leg.add(film ? FM.limb((pc || isSkirt ? 0.082 : 0.08) * lw, kr, TL - 0.03, thighC.isMaterial ? thighC : mat(thighC), { fold: bc === thighC ? 0.0028 : 0, seed: FO.seed + s * 0.3, bulge: [[0.3, 0.3, 0.004]] }).at(0, -0.03, 0) : pup ? lx(cap(0.076 * lw, 0.2, thighC, 14).at(0, -0.14, 0)) : LK.limb(0.08 * lw, kr, TL - 0.03, thighC).at(0, -0.03, 0)); if (p.bottom === 'half') leg.add(lx(cyl(0.088 * lw, 0.098 * lw, 0.22, bc, 16).at(0, -0.15, 0)));
      if (BT === 'kuchi' && film) shin.add(B3.KAAJ.kuchi(kr - 0.001, -FY - 0.012, bc.isMaterial ? bc : mat(bc), FO.seed + s * 0.3, lw)); else shin.add(film ? FM.limb(kr - 0.001, (pc ? 0.062 : fem ? 0.034 : 0.037) * wide, -FY - 0.04, shinC.isMaterial ? shinC : mat(shinC), pc ? { fold: 0.0036, seed: FO.seed + s * 0.3 } : { bulge: [[0.24, 0.22, 0.013, PI], [0.05, 0.08, 0.003, 0], [0.96, 0.07, 0.004]] }) : pup ? lx(cap((pc ? 0.066 : 0.052) * wide, 0.17, shinC, 14).at(0, -0.1, 0)) : LK.limb(kr - 0.001, (pc ? 0.062 : 0.046) * wide, -FY - 0.04, shinC)); if (pc && BT === 'salwar') shin.add(lx(lathe([[0.056, -0.245], [0.06, -0.225], [0.074, -0.2], [0.086, -0.15], [0.082, -0.09]], bc, 20)), tor(0.056, 0.008, p.accent).at(0, lx(G().at(0, -0.236, 0)).position.y, 0).rot(PI / 2, 0, 0)); else if (pc && !(BT === 'kuchi' && film)) shin.add(lx(cyl(0.062 * wide, 0.073 * wide, 0.11, bc, 16).at(0, -0.19, 0))); if (BT === 'jeans') shin.add(lx(cyl(0.0745, 0.0745, 0.026, B3.shade(p.bottomColor, 1.35), 16).at(0, -0.236, 0))); if (fem && royal) shin.add(tor(0.056, 0.011, gm).at(0, FY + 0.05, 0.012).rot(PI / 2, 0, 0));
      const SC2 = p.shoeColor, closed = ['shoe', 'keds', 'boot', 'nagra', 'heel'].includes(p.shoe), foot = closed ? SC2 || { shoe: '#2a2422', keds: '#2f6d8c', boot: '#3a2416', nagra: '#b3202a', heel: '#b3202a' }[p.shoe] : skin;
      const fo = 1 + 0.38 * sh('footS'), ank = live(G()).at(0, FY, 0); ank.add(film && !(rd && rd.claw) ? FM.foot(mat(foot), closed ? 1 : 0).sc(fo, 1, fo) : sph(0.068, foot, 14).at(0, -0.005, 0.038).sc(0.86, 0.66, 1.5)); if (p.shoe !== 'bare') ank.add(sph(0.07, p.shoe === 'shoe' || p.shoe === 'keds' ? '#f2efe8' : p.shoe === 'boot' ? '#1d1613' : p.shoe === 'nagra' || p.shoe === 'heel' ? B3.shade(foot, 0.6) : SC2 || '#5b3a22', 14).at(0, -0.035, 0.038).sc(0.92, 0.22, 1.52)); // গোড়ালির জোড়া
      if (p.shoe === 'sandal') ank.add(tor(0.052, 0.011, SC2 || '#5b3a22', PI).at(0, 0, 0.065).sc(1.05, 1, 1.3)); if (p.shoe === 'keds') ank.add(sph(0.034, '#f2efe8', 12).at(0, -0.012, 0.115).sc(1.3, 0.8, 0.9), [0, 1, 2].map((i) => cyl(0.0042, 0.0042, 0.05, '#ffffff', 6).at(0, 0.038 - i * 0.009, 0.042 + i * 0.021).rot(0, 0, PI / 2)));
      if (p.shoe === 'boot') ank.add(lathe([[0.066, -0.01], [0.063, 0.05], [0.069, 0.11], [0.074, 0.118], [0.068, 0.12]], mat(foot, { ds: 1 }), 20), tor(0.07, 0.007, B3.shade(foot, 1.4)).at(0, 0.112, 0).rot(PI / 2, 0, 0));
      if (p.shoe === 'heel') ank.add(cone(0.017, 0.05, foot, 10).at(0, -0.032, -0.03).rot(PI, 0, 0), sph(0.012, '#f0c24a', 8).at(0, 0.024, 0.105));
      if (p.shoe === 'nagra') ank.add(tube([[0, -0.015, 0.125], [0, -0.006, 0.158], [0, 0.022, 0.168], [0, 0.036, 0.15]], 0.011, foot, 10, 7), sph(0.013, '#f0c24a', 8).at(0, 0.036, 0.148), tor(0.03, 0.005, '#f0c24a').at(0, 0.031, 0.068).rot(PI / 2 + 0.35, 0, 0));
      shin.add(ank); rig[L ? 'fL' : 'fR'] = ank;
      if (bc && bc.isMaterial) { K.evenCloth(leg, bc); K.evenCloth(shin, bc); }
      leg.add(shin); hips.add(leg); rig[L ? 'lL' : 'lR'] = leg; rig[L ? 'kL' : 'kR'] = shin;
    }

    /* মাথা */
    const hw0 = buildHeadwear(p); let SH0 = null;
    if (SC) {
      SH0 = (film ? B3.filmHead : B3.storyHead)(p, rd, (g, cover) => { if (X.hair[p.hair]) X.hair[p.hair].f(g, p, cover); }, years); hw0.scale.set(0.87, 1, 0.9); head.add(SH0.g, hw0);
      if (rd) { const q = G(); rd.head(q, p); q.scale.set(p.race === 'rakshas' || p.race === 'khokkos' ? 0.93 : 0.88, 1, 0.94); head.add(q); if (rd.body) Object.assign(rig, rd.body(spine, p)); }
    } else {
    if (rd && rd.skull) head.add(rd.skull(p)); else if (film && rd) head.add(FM.beastHead(p.race, skin, rd.muzzle ? rd.muzzle(p) : skin, up)); else if (!rd || !rd.muzzle) head.add(LK.head(skin)); else head.add(sph(HR, skin, 32).sc(1, 0.96, 0.96), sph(0.2, rd && rd.muzzle ? rd.muzzle(p) : skin, 20).at(0, -0.16, 0.06).sc(1.15, 0.82, 1));
    if (p.head !== 'hijab' && (!rd || rd.ears)) for (const s of [-1, 1]) { head.add(sph(0.068, skin, 14).at(s * 0.335, -0.02, -0.01).sc(0.55, 1, 0.8)); if (p.lash && (!p.ear || p.ear === 'auto')) head.add(sph(0.02, mat('#f5cf5b', { metal: 0.6, rough: 0.3 }), 10).at(s * 0.345, -0.105, 0)); }
    if (!rd || rd.nose) head.add(sph(0.034, new T3.Color(skin).offsetHSL(0, 0.02, -0.03).getStyle(), 14).at(0, -0.055, 0.335).sc(1.1, 0.85, 0.8));
    if (wrinkle > 0.25 && !p.tip) for (const y of [0.165, 0.2]) { const q = Math.sqrt(1 - (y / (HR * 0.96)) ** 2) * HR, c = new T3.Color(skin).multiplyScalar(1 - 0.35 * wrinkle).getStyle(); head.add(tube([-0.32, -0.16, 0, 0.16, 0.32].map((a) => [Math.sin(a) * q, y + Math.cos(a * 9) * 0.004, Math.cos(a) * q * 0.96]), 0.0055, c, 10, 5)); }
    if (p.tip) head.add(sph(0.018, '#d3202f', 10).at(0, 0.115, 0.312).sc(1, 1, 0.4));
    head.add(buildHair(p), hw0);
    if (rd) { rd.head(head, p); if (rd.body) Object.assign(rig, rd.body(spine, p)); }
    }
    if (p.ear && !['auto', 'none'].includes(p.ear) && p.head !== 'hijab' && (!rd || SC)) for (const s of [-1, 1]) head.add(B3.earring(p.ear, p.earColor || '#e8b93c').at(s * (SC ? 0.291 : 0.35), SC ? -0.085 : -0.09, 0.008));
    if (p.mask && !rd) head.add(B3.faceMask(SC, p.maskColor || '#8fc4dd'));
    if (p.warts) for (const [x, y, z, r] of [[-0.2, -0.1, 0.27, 0.022], [0.23, -0.04, 0.245, 0.026], [0.1, 0.16, 0.285, 0.018], [-0.13, 0.17, 0.27, 0.022], [0.15, -0.19, 0.255, 0.02], [-0.25, 0.06, 0.225, 0.02]]) head.add(sph(r, B3.shade(skin, 0.72), 9).at(x, y, z));
    if (X.extra) X.extra(spine, head, p, b);
    if (p.beard !== 'none' && !SC && !rd) head.add(LK.beard(p, years));
    else if (p.beard !== 'none' && !SC) {
      const c = p.hairColor;
      if (p.beard !== 'short' || years >= 60) for (const s of [-1, 1]) head.add(cap(0.02, 0.07, c, 8).at(s * 0.045, -0.1, 0.327).rot(0, s * 0.2, PI / 2 + s * 0.28));
      if (['short', 'full', 'goatee'].includes(p.beard)) for (let i = p.beard === 'goatee' ? 4 : 0; i < (p.beard === 'goatee' ? 7 : 11); i++) { const a = -1.25 + i * 0.25; head.add(sph(0.062, c, 10).at(Math.sin(a) * 0.29, -0.265 + Math.abs(a) * 0.13, Math.cos(a) * 0.235).sc(1, 1, 0.6)); }
      if (p.beard === 'long') { for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25; head.add(sph(0.068, c, 10).at(Math.sin(a) * 0.29, -0.26 + Math.abs(a) * 0.14, Math.cos(a) * 0.23).sc(1, 1.1, 0.6)); } head.add(cone(0.17, 0.3, c, 16).at(0, -0.4, 0.17).rot(PI + 0.12, 0, 0).sc(1, 1, 0.6)); }
    }

    // চোখ
    const eGap = sh('eyeGap') * 0.028, eUp = sh('eyeY') * 0.028, eTilt = sh('eyeTilt') * 0.32, EK = 1 + 0.3 * sh('eyeS'), EW = EK * (1 + 0.22 * sh('eyeW')), bTilt = sh('browA') * 0.4, bUp = Math.min(0.026, sh('browY') * 0.026 + eUp + (EK - 1) * 0.07), eyes = [], flat = rd && rd.flat; let fc = null; // flat: সমতল মুখের z (যেমন টিনের মাথা)
    if (!SC) {
    for (const s of [-1, 1]) {
      const e = live(G()).at(s * 0.122, 0.018 + up, 0.296 + (up > 0.1 ? 0.012 : 0)); e.rotation.y = s * 0.36; if (flat) { e.position.z = flat; e.rotation.y = 0; }
      e.position.x += s * eGap; e.position.y += eUp; e.rotation.z = s * eTilt;
      const FE = film ? B3.filmEye.make(s, p, rd, 0.074) : null; if (FE) { FE.e.position.set(0, 0, -0.036); e.rotation.y = 0; e.add(FE.e); FE.blind = p.blind || (p.oneEye && s > 0); }
      const iris = FE ? null : LK.eye(e, s, p, rd);
      head.add(e); let shut = null; if (!rd) { shut = live(G(LK.shut())).at(e.position.x, e.position.y - 0.012, e.position.z + 0.004); shut.rotation.y = s * 0.36; shut.rotation.z = s * eTilt; shut.scale.x = EW; shut.visible = false; head.add(shut); }
      const br = live(G()).at(s * (0.125 + eGap), 0.135 + up + bUp, 0.298); br.add(LK.brow(s, p.browColor || (years > 60 ? B3.shade(p.hairColor, 0.88) : p.hairColor), p.lash, years > 60)); br.scale.set(1 + 0.3 * sh('browL'), 1 + 0.6 * sh('browT'), 1 + 0.3 * sh('browT')); br.rotation.y = s * 0.36; if (flat) { br.position.z = flat + 0.012; br.rotation.y = 0; } head.add(br);
      const tear = live(G()).at(s * (0.13 + eGap), -0.08, 0.315); tear.add(sph(0.022, mat('#8fd4ff', { rough: 0.1, glow: 0.25 }), 10).sc(0.8, 1.3, 0.6)); head.add(tear);
      eyes.push({ s, e, iris, br, tear, shut, FE });
      if (p.glasses !== 'none') { const dk = /^sun/.test(p.glasses), c = p.glassColor || (dk ? '#101014' : '#2b2320'), rm = /sq|cat/.test(p.glasses) && B3.lens(p.glasses, 0.084, s); head.add((rm ? tube(rm, 0.0095, c, 44, 7) : tor(0.088, 0.0095, c)).at(s * (0.122 + eGap), 0.014 + eUp, 0.342).rot(0, s * 0.22, 0), cyl(0.007, 0.007, 0.32, c, 6).at(s * 0.275, 0.02 + eUp, 0.17).rot(PI / 2, 0, s * 0.36)); if (dk) head.add((rm ? K.ext(rm, 0.012, mat('#101014', { rough: 0.15 })) : sph(0.086, mat('#101014', { rough: 0.15 }), 18).sc(1, 1, 0.25)).at(s * (0.122 + eGap), 0.014 + eUp, 0.335).rot(0, rm ? s * 0.22 : 0, 0)); }
    }
    if (p.glasses !== 'none') head.add(cyl(0.007, 0.007, 0.07, p.glassColor || '#2b2320', 6).at(0, 0.022 + eUp, 0.362).rot(0, 0, PI / 2));
    fc = faceCanvas(wrinkle, sh); const fm = new T3.Mesh(faceGeo, fc.m); fm.scale.set(1, 0.97, 1.0); fm.position.set(0, 0, -0.004); fm.receiveShadow = true; fm.userData.keep = true; fm.userData.ownMat = true; fm.renderOrder = 2; head.add(fm);
    fm.geometry = faceGeo.clone(); // dispose নিরাপদ রাখতে
    const soft = !rd || (!rd.muzzle && !rd.skull), chinPush = fm.geometry.attributes.position; // থুতনির ফোলা অংশের উপর মুখ বসানো
    for (let i = 0; i < chinPush.count; i++) {
      if (flat) { chinPush.setZ(i, flat + 0.004); continue; } const v = new T3.Vector3().fromBufferAttribute(chinPush, i), dir = v.clone().normalize(); if (soft) { dir.multiplyScalar(LK.headR(dir.x, dir.y, dir.z) + 0.0035); chinPush.setXYZ(i, dir.x, dir.y / 0.97, dir.z + 0.004); continue; }
      const c = new T3.Vector3(0, -0.16, 0.06), sc = new T3.Vector3(0.23, 0.164, 0.2);
      const o = c.clone().multiplyScalar(-1).divide(sc), d = dir.clone().divide(sc), a = d.dot(d), h = o.dot(d), q = h * h - a * (o.dot(o) - 1);
      if (q > 0) { const far = (-h + Math.sqrt(q)) / a + 0.006; if (far > v.length()) chinPush.setXYZ(i, dir.x * far, dir.y * far, dir.z * far); }
    }
    fm.geometry.computeVertexNormals();
    }

    K.bake(root); B3.bendCharacter(p, head, spine, SC); for (const e of eyes) e.y0 = e.br.position.y;
    /* শ্বাসে বুক ফোলা: জামা, গয়না, আঁচল একসাথে (morph target, GPU তে হয় বলে হালকা) */
    const chest = p.still ? [] : spine.children.filter((m) => m.isMesh && m.userData.owned);
    for (const m of chest) {
      const a = m.geometry.attributes.position, d = new Float32Array(a.count * 3), one = (v) => B3.clamp(v / 0.13, -1, 1);
      for (let i = 0; i < a.count; i++) { const y = a.getY(i), w = B3.smooth((y - 0.03) / 0.18) * (1 - B3.smooth((y - 0.37) / 0.08)), z = one(a.getZ(i)); d[i * 3] = one(a.getX(i)) * 0.015 * w; d[i * 3 + 1] = 0.01 * w; d[i * 3 + 2] = z * (z > 0 ? 0.042 : 0.016) * w; }
      m.geometry.morphAttributes.position = [new T3.Float32BufferAttribute(d, 3)]; m.geometry.morphTargetsRelative = true; m.updateMorphTargets();
    }
    const AY = 0.355, HX0 = head.position.y;
    const lip = p.lipColor || new T3.Color(skin).multiplyScalar(0.32).getStyle(), seed = B3.charSeed(par);
    const flags = []; root.traverse((o) => { if (o.userData.flag) flags.push(o); });
    const slouch = A[2];

    /* হাতের ছোঁয়া: মাথা বা শরীরের ঠিক উপরে কোন বিন্দুতে হাত লাগবে, একবার রশ্মি ছুঁড়ে মেপে মনে রাখা */
    const UA = 0.2, FA = 0.27, LONG = 1.32, spots = new Map(), v3 = () => new T3.Vector3(), tgt = v3(), hv = v3(), el = v3(), pole = v3(), ax = v3(), q1 = new T3.Quaternion(), q2 = new T3.Quaternion();
    const spot = (at, s) => {
      const key = at + s; if (spots.has(key)) return spots.get(key);
      const [w, x, y, z, h = 0] = B3.SPOTS[at], node = w === 'h' ? head : spine, ms = [], c = v3().set(0, h, 0), arm = s > 0 ? rig.aL : rig.aR; let got = null;
      if (w === 'h') head.traverse((m) => m.isMesh && m.visible && ms.push(m)); else spine.children.forEach((m) => m.isMesh && ms.push(m));
      root.updateWorldMatrix(true, true); const rc = new T3.Raycaster(), W = node.localToWorld(c.clone());
      for (let k = 0; k <= 8 && !got; k++) { // হাত না পৌঁছালে একটু নিচের দিকে সরে আসে
        const d = v3().set(s * (x + (w === 'h' && k ? k * 0.09 : 0)), y - (w === 'h' ? k * 0.13 : 0), z).normalize(), from = node.localToWorld(c.clone().addScaledVector(d, 1.5)); rc.set(from, W.clone().sub(from).normalize());
        const hit = rc.intersectObjects(ms, false)[0], p1 = hit ? node.worldToLocal(hit.point.clone()) : c.clone().addScaledVector(d, w === 'h' ? 0.33 : 0.17), far = w === 'h' ? p1.clone().multiply(head.scale).add(head.position) : p1.clone();
        if (far.sub(arm.position).length() < (UA + FA) * AK * (y > 0.6 ? LONG : 1) - 0.01 || k === 8 || w !== 'h' || y < 0) got = { p: p1.addScaledVector(d, 0.012), w };
      }
      spots.set(key, got); return got;
    };
    const reach = (r) => {
      const s = r.any && rig.busyR && !rig.busyL ? 1 : r.s, L = s > 0, arm = L ? rig.aL : rig.aR, fore = L ? rig.eL : rig.eR, k = spot(r.at, s), pl = B3.SPOTS[r.at][5] || [1, -0.25, 0.1];
      tgt.copy(k.p); tgt.x += s * r.m[0]; tgt.y += r.m[1]; tgt.z += r.m[2]; if (k.w === 'h') tgt.multiply(head.scale).applyQuaternion(head.quaternion).add(head.position); solve(s, r.w, pl);
    };
    // tgt: বুকের হিসাবে লক্ষ্য; কাঁধ আর কনুই ঘুরিয়ে হাত সেখানে নেয়
    const solve = (s, w, pl) => {
      const L = s > 0, arm = L ? rig.aL : rig.aR, fore = L ? rig.eL : rig.eR; tgt.sub(arm.position);
      const N = tgt.length() / AK, X = B3.clamp(N / (UA + FA - 0.004), 1, LONG), D = B3.clamp(N / X, 0.12, UA + FA - 0.004), // বড় মাথায় হাত না পৌঁছালে কার্টুনের মতো একটু লম্বা হয়
        ce = B3.clamp((D * D - UA * UA - FA * FA) / (2 * UA * FA), -1, 1), e = Math.acos(ce); tgt.normalize();
      q1.setFromUnitVectors(hv.set(0, -UA - FA * ce, FA * Math.sin(e)).normalize(), tgt); el.set(0, -1, 0).applyQuaternion(q1); el.addScaledVector(tgt, -el.dot(tgt)); pole.set(s * pl[0], pl[1], pl[2]); pole.addScaledVector(tgt, -pole.dot(tgt)); // কনুই বাইরের দিকে
      const an = Math.atan2(ax.crossVectors(el, pole).dot(tgt), el.dot(pole)); q2.setFromAxisAngle(tgt, an).multiply(q1); arm.quaternion.slerp(q2, w); fore.rotation.x += (-e - fore.rotation.x) * w; arm.scale.setScalar(AK * (1 + (X - 1) * w));
    };
    const has = (v) => v && v !== 'none'; rig.busyR = has(p.hand); rig.busyL = has(p.hand2); root.userData.film = !!film; root.userData.spot = spot; root.userData.rig = rig;
    // দুজনের হাত মেলাতে (js/human/rig.js এর B3.contact): palm তালু এখন কোথায়, far কত দূর (১ = পুরো নাগাল), handTo সেখানে নেওয়া
    root.userData.palm = (s) => { const f = s > 0 ? rig.eL : rig.eR; f.updateWorldMatrix(true, false); return f.localToWorld(v3().set(0, -FA, 0)); };
    root.userData.reachAt = (s) => { const a = s > 0 ? rig.aL : rig.aR; a.updateWorldMatrix(true, false); const p = a.getWorldPosition(v3()); return { p, r: (UA + FA) * AK * spine.getWorldScale(v3()).y }; };
    root.userData.far = (s, W) => { spine.updateWorldMatrix(true, false); return spine.worldToLocal(W.clone()).sub((s > 0 ? rig.aL : rig.aR).position).length() / ((UA + FA) * AK); };
    root.userData.handTo = (s, W, w) => { spine.updateWorldMatrix(true, false); tgt.copy(spine.worldToLocal(W.clone())); solve(s, w, [1, -0.7, -0.35]); };

    const hang = []; root.traverse((o) => { if (o.userData.hang) hang.push(o); });
    /* প্রতি ফ্রেমে ভঙ্গি বসানো */
    root.userData.apply = (q0, f0, lips, t, ph = 0, live = 0) => { // ph: দৃশ্যের কোন চরিত্র, যাতে সবার শ্বাস আলাদা তালে চলে; live: এডিটর থেমে থাকলে বাড়তি সময়, ভিডিওতে 0
      let q = q0, f = f0; const lp = typeof lips === 'number' ? { o: lips, w: 0, c: 0, f: 0, on: lips > 0 ? 1 : 0 } : lips, mouth = lp.o; // lips: B3.lipsAt এর ফল
      if (q.M && q.M.length) { f = { ...f }; for (const [m, w] of q.M) for (const k in m) f[k] += (m[k] - f[k]) * w; }
      if (!p.still) {
        const V = B3.lifeAt(t + live, seed + ph, years), calm = (1 - B3.smooth(Math.abs(q.Lf - q.Rf) / 0.4)) * (1 - B3.smooth(Math.abs(q.rx) / 0.5)) * (1 - B3.smooth(q.y / 0.05)), old = 1 + 0.5 * B3.smooth((years - 60) / 25);
        q = { ...q, sx: q.sx - 0.042 * V.b * old, hx: q.hx + 0.032 * V.b + mouth * 0.035, lo: q.lo + 0.05 * V.b, ro: q.ro + 0.05 * V.b, rz: q.rz + 0.016 * V.sway * calm, sz: q.sz - 0.026 * V.sway * calm, sy: q.sy + 0.04 * V.turn * calm, hy: q.hy + 0.11 * V.turn * (0.35 + 0.65 * calm) + V.lx * 0.12, hz: q.hz + 0.045 * V.tilt };
        // দাঁড়িয়ে থাকলে ভর একবার এ-পায়ে, একবার ও-পায়ে; অন্য হাঁটু একটু ঢিলা
        const wt = V.shift * calm * (q.g ? 1 - q.g : 1) * (q.y > -0.03 ? 1 : 0), wl = Math.max(0, -wt), wr = Math.max(0, wt); q.rz -= 0.016 * wt; q.sz += 0.034 * wt; q.hz -= 0.014 * wt; q.Lf += 0.1 * wl; q.Lk += 0.19 * wl; q.La -= 0.09 * wl; q.Rf += 0.1 * wr; q.Rk += 0.19 * wr; q.Ra -= 0.09 * wr;
        f = { ...f, eo: f.eo * V.lid, lx: f.lx + V.lx * (1 - 0.6 * Math.min(1, Math.abs(f.lx))), ly: f.ly + V.ly, by: f.by + mouth * 0.2 };
        for (const m of chest) m.morphTargetInfluences[0] = V.b * old;
        rig.aL.position.y = rig.aR.position.y = AY + 0.02 * V.b * old; head.position.y = HX0 + 0.013 * V.b * old;
      }
      const long = root.userData.stride = isSkirt ? (p.bottom === 'skirt' && BT !== 'ghagra' && p.top !== 'borka' ? 1 : 0.72) : 1; // লম্বা কাপড়ে ছোট পদক্ষেপ
      const g = q.g || 0, lim = (v) => (Math.abs(v) < 1 ? v * (long + (1 - long) * g) : v); // হাঁটার সময় পদক্ষেপ আগেই ছোট করা থাকে (stride)
      const Q = { Lf: lim(q.Lf), Rf: lim(q.Rf), Lk: q.Lk, Rk: q.Rk, Lo: q.Lo, Ro: q.Ro };
      const sc = body.scale.y;
      const gr = tall ? q.gr || 0 : 0, GL = 1 + (LL - 1) * gr, seatY = (tall && q.y < 0 ? B3.lerp(LL * (0.62 + q.y), 0.62 + q.y, B3.smooth(-q.y / 0.17)) - 0.62 * LL : q.y); body.position.set((q.x || 0) * GL * sc, B3.lerp(seatY, LL * q.y, gr) * sc + (q.gy || 0) * LL * sc, q.z * GL * sc); body.rotation.set(q.rx, q.ry, q.rz);
      spine.rotation.set(q.sx + slouch, q.sy, q.sz); head.rotation.set(q.hx - slouch, q.hy, q.hz);
      rig.aL.rotation.set(-q.lf, -q.lw, q.lo); rig.aR.rotation.set(-q.rf, q.rw, -q.ro);
      rig.eL.rotation.x = -q.le; rig.eR.rotation.x = -q.re;
      rig.aL.scale.setScalar(AK); rig.aR.scale.setScalar(AK); if (q.R) for (const r of q.R) if (r.w > 0.002) reach(r);
      rig.lL.rotation.set(-Q.Lf, q.Lt || 0, Q.Lo, 'XZY'); rig.lR.rotation.set(-Q.Rf, -(q.Rt || 0), -Q.Ro, 'XZY'); rig.kL.rotation.x = Q.Lk; rig.kR.rotation.x = Q.Rk; rig.fL.rotation.x = q.La || 0; rig.fR.rotation.x = q.Ra || 0;
      skirts.forEach((s) => s.userData.deform(Q));
      for (const s of [1, -1]) if (hands[s]) { const L = s > 0, hold = L ? rig.busyL : rig.busyR, c = L ? q.lc : q.rc, live = p.still ? 0 : 0.07 * Math.sin((t + 9) * 0.9 + seed * 7 + s); hands[s].userData.pose(hold ? Math.max(0.8, c || 0) : (c || 0) + live, hold ? 0 : B3.clamp((L ? q.lp : q.rp) || 0, 0, 1)); } // আঙুল
      for (const side of [1, -1]) if (rig['item' + side]) { // বেলুন সবসময় উপরে
        const it = rig['item' + side]; it.parent.updateWorldMatrix(true, false); const w = it.parent.getWorldQuaternion(new T3.Quaternion()), q0 = it.userData.q0 || (it.userData.q0 = it.quaternion.clone()), up = it.userData.upright === 'up' ? B3.smooth((new T3.Vector3(0, -1, 0).applyQuaternion(w).y + 0.55) / 0.7) : 1, q = w.invert().multiply(root.getWorldQuaternion(new T3.Quaternion())); if (up < 1) it.quaternion.copy(q0).slerp(q, up); else it.quaternion.copy(q); if (it.userData.face) it.quaternion.multiply(q0); // 'up': হাত উপরে তুললে তবেই সোজা হয় (মাইক)
      }
      for (const e of eyes) {
        const eo = p.blind || (p.oneEye && e.s > 0) ? 0.05 : B3.clamp(f.eo * (1 - ((e.s < 0 ? f.wk : f.wl) || 0)), 0.05, 1.25); if (e.FE) { B3.filmEye.pose(e.FE, f); e.e.scale.set(EW, EK, EK); } else { e.e.scale.set(EW, eo * EK, EK);
        if (e.shut) { const c = eo < 0.24; e.shut.visible = c; e.e.visible = !c; if (c) e.shut.scale.y = f.s > 0.55 ? 1.35 : -0.9; } // হাসিতে ⌒, ঘুমে ⌣
        e.iris.position.set(f.lx * 0.018, f.ly * 0.02, 0); }
        e.br.position.y = e.y0 + f.by * 0.032; e.br.rotation.z = e.s * (f.ba * 0.42 + bTilt);
        e.tear.visible = f.tr > 0.3; if (e.tear.visible) { const k = (t * 0.9 + (e.s > 0 ? 0.5 : 0)) % 1; e.tear.position.y = -0.07 - k * 0.14; e.tear.scale.setScalar(1 - k * 0.45); }
      }
      const op = (f.o * (1 - lp.on) + (mouth * 0.88 + f.o * 0.14) * lp.on) * (1 - lp.c); const lq = f.mw ? { ...lp, w: f.mw * (1 - lp.on) + lp.w * lp.on, on: 1 } : lp; if (SH0) SH0.draw(f, op, t, lq); else fc.draw(f.s, op, f.bl, lip, lq); // কথার সময় ভাবের হাঁ নয়, অক্ষরের হাঁ
      if (hang.length) { const tx = q.rx + q.sx + q.hx, tz = q.rz + q.sz + q.hz, st = (q.ph || 0) * Math.PI * 4, go = q.g || 0; for (const h of hang) { const s = h.userData.hang; h.rotation.set(B3.clamp(-0.85 * tx, -0.5, 1) + 0.1 * go * Math.sin(st + s * 0.5) + 0.012 * Math.sin(t * 1.3 + s + seed * 6), 0, B3.clamp(-0.8 * tz, -0.4, 0.4) + 0.05 * go * Math.sin(st * 0.5 + s) + 0.01 * Math.sin(t * 0.9 + seed * 9)); } } // বেণী মাটির দিকেই ঝোলে, হাঁটলে দোলে
      flags.forEach((m) => B3.waveFlag(m, t));
      if (rig.tail) rig.tail.rotation.set(Math.sin(t * 1.7) * 0.06, Math.sin(t * 2.3 + seed * 6) * 0.28, 0);
      if (rig.wingL) { const w = 0.1 + Math.sin(t * (q.y > 0.05 ? 16 : 3.2)) * (q.y > 0.05 ? 0.55 : 0.13) + Math.max(0, q.lw) * 0.25; rig.wingL.rotation.z = w; rig.wingR.rotation.z = -w; } // লাফালে ডানা জোরে ঝাপটায়
    };
    root.userData.headY = (0.62 * LL + HY + 0.42 * HS) * A[0] * p.height; root.userData.leg = LL; root.userData.stride = (isSkirt ? (p.bottom === 'skirt' && BT !== 'ghagra' && p.top !== 'borka' ? 1 : 0.8) : 1) * (1 - 0.3 * B3.smooth((years - 58) / 25));
    root.userData.seed = seed;
    root.userData.apply({ ...B3.POSE0 }, { ...B3.FACE0 }, 0, 0);
    return root;
  };
  B3.charSeed = (p) => { let h = 7; const s = JSON.stringify(p || {}, (k, v) => (B3.SEED_SKIP.has(k) ? undefined : v)); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h / 9973; };
})(window.B3);
