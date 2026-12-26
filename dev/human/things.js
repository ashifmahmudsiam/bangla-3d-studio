module.exports = [
  { id: 'eyes', zip: 'system', dir: 'eyes/high-poly', kind: 'eye' },
  { id: 'teeth', zip: 'system', dir: 'teeth/teeth_base', kind: 'mouth' },
  { id: 'tongue', zip: 'system', dir: 'tongue/tongue01', kind: 'mouth' },
  { id: 'lashes', zip: 'system', dir: 'eyelashes/eyelashes01', kind: 'lash' }
];
const PATCH = [[0.303, 0.247, 0.028], [0.437, 0.247, 0.028], [0.372, 0.565, 0.045, 0.06]];
const skin = (id, zip, file) => ({ id, zip, file, size: 2048, q: 0.86, patch: PATCH, from: [0.37, 0.33], mean: [0.28, 0.12, 0.46, 0.42] });
module.exports.tex = [
  skin('skin_m1', 'system', 'young_lightskinned_male_diffuse3.png'), skin('skin_m2', 'system', 'middleage_lightskinned_male_diffuse2.png'), skin('skin_m3', 'skins02', 'old_eurasian_male_diffuse.png'),
  skin('skin_f1', 'system', 'young_lightskinned_female_diffuse3.png'), skin('skin_f2', 'skins01', 'middleage_eurasian_female_diffuse.png'), skin('skin_f3', 'skins01', 'old_eurasian_female_diffuse.png'),
  { id: 'eye', zip: 'system', file: 'materials/brown_eye.png', size: 512 }, { id: 'eye2', zip: 'system', file: 'materials/brownlight_eye.png', size: 512 }, { id: 'teeth', zip: 'system', file: 'teeth_base/teeth.png', size: 512 }, { id: 'tongue', zip: 'system', file: 'tongue01_diffuse.png', size: 256 }, { id: 'lashes', zip: 'system', file: 'eyelashes01.png', size: 512 }
];
const S='system',h=(id,n,o)=>({id,zip:S,dir:'hair/'+n,...o});
module.exports.push(
  h('h_short','short02'),h('h_crop','short01'),h('h_slick','short04'),h('h_pony','ponytail01'),h('h_braid','braid01'),h('h_long','long01'),h('h_afro','afro01'),
  {id:'w_m',zip:S,dir:'eyebrows/eyebrow001'},{id:'w_m2',zip:S,dir:'eyebrows/eyebrow012'},{id:'w_f',zip:S,dir:'eyebrows/eyebrow010'},{id:'w_f2',zip:S,dir:'eyebrows/eyebrow005'},
  {id:'b_full',zip:'beard',dir:'clothes/grinsegold_beard_sigmund_wip'},{id:'b_must',zip:'beard',dir:'clothes/rehmanpolanski_moustache_viking'},{id:'b_scruff',zip:'beard',dir:'clothes/wdg_scruffy_beard'},
  {id:'c_tee',zip:'shirts01',dir:'clothes/toigo_basic_tucked_t-shirt'},{id:'c_polo',zip:'shirts01',dir:'clothes/namuhekam_male_polo_shirt'},{id:'c_shirt',zip:S,dir:'clothes/male_casualsuit01'},{id:'c_knit',zip:'shirts01',dir:'clothes/toigo_fisherman_sweater'},{id:'c_ftee',zip:'shirts01',dir:'clothes/joepal_crude_t-shirt_female'},
  {id:'c_pants',zip:'pants01',dir:'clothes/toigo_wool_pants'},{id:'c_cargo',zip:'pants01',dir:'clothes/cortu_cargo_pants'},{id:'c_suit',zip:'suits01',dir:'clothes/toigo_male_suit_3'},{id:'c_skirt',zip:'skirts01',dir:'clothes/toigo_long_full_skirt'},
  {id:'s_shoe',zip:S,dir:'clothes/shoes03'},{id:'s_keds',zip:S,dir:'clothes/shoes05'}
);
const g=(id,file,o={})=>({id,zip:S,file,size:1024,q:.82,gray:.62,con:1,...o});
module.exports.tex.push(
  g('h_short','short02_diffuse.png'),g('h_crop','short01_diffuse.png'),g('h_slick','short04_diffuse.png'),g('h_pony','ponytail01_diffuse.png'),g('h_braid','braid01_diffuse.png'),g('h_long','long01_diffuse.png'),g('h_afro','afro_diffuse.png'),
  g('w_m','eyebrow001.png',{size:512}),g('w_m2','eyebrow012.png',{size:512}),g('w_f','eyebrow010.png',{size:512}),g('w_f2','eyebrow005.png',{size:512}),
  g('b_full','Material_Diffuse_Color1_d.png',{zip:'beard'}),g('b_must','MoustacheViking.png',{zip:'beard',size:512}),g('b_scruff','beard2_texture-SMUDGE2.png',{zip:'beard'}),
  g('c_tee','T-shirt_basic.png',{zip:'shirts01',gray:.75}),g('c_polo','Polo_Base_Color.png',{zip:'shirts01',gray:.75}),{id:'c_shirt',zip:S,file:'/male_casualsuit01_diffuse.png',size:1024},g('c_knit','shirt-knit.png',{zip:'shirts01',gray:.7}),g('c_ftee','CrudeFemaleTshirtDiffuse.png',{zip:'shirts01',gray:.75}),
  g('c_pants','Pants_wool.png',{zip:'pants01',gray:.7}),{id:'c_cargo',zip:'pants01',file:'cargo_pants_diff.png',size:1024},{id:'c_suit',zip:'suits01',file:'NewSuit3.png',size:1024},g('c_skirt','skirtFullLong.png',{zip:'skirts01'}),
  {id:'s_shoe',zip:S,file:'shoes03_diffuse.png',size:512},{id:'s_keds',zip:S,file:'shoes05_diffuse.png',size:512}
);
{ const q = [['h_bun', 'rehmanpolanski_hair_bun_brown'], ['h_two', 'elvs_double_mh_braid'], ['h_straight', 'culturalibre_hair_01'], ['h_soft', 'culturalibre_hair_02']]; for (const [id, d] of q) module.exports.push({ id, zip: 'hair01', dir: 'hair/' + d }); }
for (const [id, f] of [['h_bun', 'Hair_bun_brown.png'], ['h_two', 'elvs_double_mh_braid/braid01_diffuse_black.png'], ['h_straight', 'culturalibre_hair_01/diffuse_black.png'], ['h_soft', 'male02_diffuse_black.png']]) module.exports.tex.push({ id, zip: 'hair01', file: f, size: 1024, q: 0.82, gray: 0.62 });
module.exports.tex.push({ id: 'c_shirt2', zip: 'system', file:'/male_casualsuit01_diffuse.png', size: 1024, gray: 0.7, mean: [0, 0.45, 1, 1] });
