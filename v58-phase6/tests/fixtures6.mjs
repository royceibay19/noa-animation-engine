// Phase 6 test fixtures: synthetic timed scripts with FRESH names / places / props (not used to write the rules).
export function timed(text, per = .32, gap = .45) {
  const words = []; let t = .2;
  for (const w of text.split(/\s+/).filter(Boolean)) {words.push({text: w, start: +t.toFixed(3), end: +(t + per - .04).toFixed(3)}); t += per + (/[.?!]$/.test(w) ? gap : 0);}
  return {words, duration: +(t + .3).toFixed(3), language: 'xx'};
}
export const EN = {
  text: 'Every morning, Rosa walks to the bakery. She buys bread, and the baker hands it to her. At home, she prepares breakfast for her son. Later, she calls her sister on the phone. Do you remember who helped you?',
  meta: {lang: 'en', names: ['Rosa'], cast: [{role: 'rosa', character: 'maria'}, {role: 'baker', character: 'mang-tonyo', aliases: ['baker']}, {role: 'son', character: 'ben', aliases: ['son']}, {role: 'noa', character: 'noa'}]},
};
export const TL = {
  text: 'Tuwing hapon, naglalakad si Carlo papunta sa tindahan. Bumili siya ng gatas, at iniabot ito ng tindera sa kanya. Malungkot si Carlo dahil wala siyang kasama. Ikaw, sino ang kasama mo?',
  meta: {lang: 'tl', names: ['Carlo'], cast: [{role: 'carlo', character: 'mang-tonyo'}, {role: 'tindera', character: 'ate-joy', aliases: ['tindera']}, {role: 'noa', character: 'noa'}]},
};
