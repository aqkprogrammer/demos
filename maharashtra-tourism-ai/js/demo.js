// Demo engine: answers, itinerary wording and photo matching from static curated data, no API key needed.
// It reads real inputs (your words, your photo, live weather); it is not a language or vision model and is labelled "Demo mode".
import { PLACES, BY_ID, FESTIVALS, KUMBH, UNESCO, km } from './data.js';
import { PHOTOS } from './photos.js';
import { state, placesIn, monthName, WX } from './core.js';

const L = (en, hi, mr, ja) => ({ en, hi, mr, ja })[state.lang] ?? en;
const N = (p) => p.name[state.lang];
const join = (list) => list.join(state.lang === 'ja' ? '、' : ', ');
const locale = () => ({ en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', ja: 'ja-JP' })[state.lang];
const date = (d) => new Date(d + 'T12:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });

/* ================= conversational guide ================= */
const RX = {
  emergency: /emergency|police|ambulance|accident|help me|आपात|पुलिस|मदत|अपघात|緊急|救急/i,
  plan: /[0-9०-९]+\s*-?\s*(days?\b|दिन|दिवस|日間)|itinerar|plan (a|my|me)|योजना बना|सहल आख|旅程/i,
  hello: /^\s*(hi+|hello|hey|namaste|namaskar|good (morning|evening)|नमस्ते|नमस्कार|こんにちは)\b/i,
  thanks: /thank|धन्यवाद|शुक्रिया|आभार|ありがとう/i,
  kumbh: /kumbh|simhastha|snan|कुंभ|सिंहस्थ|स्नान|クンブ/i,
  weather: /weather|temperature|rain(ing)?\b|forecast|hot|मौसम|तापमान|बारिश|हवामान|पाऊस|天気|気温/i,
  distance: /how far|distance|km\b|between|from .+ to |दूरी|कितनी दूर|अंतर|किती लांब|距離/i,
  reach: /reach|get (to|there|from)|how do i|train|airport|bus|transport|कैसे पहुँच|कसे जा|行き方|アクセス/i,
  when: /best (time|month|season)|when (should|to)|कब जाएँ|सबसे अच्छा समय|कधी जा|उत्तम काळ|いつ|ベストシーズン/i,
  food: /food|\beat\b|खाएँ|खावे|चाख|dish|cuisine|vegetarian|restaurant|खाना|भोजन|व्यंजन|खाद्य|जेवण|料理|食べ/i,
  seniors: /senior|elderly|easy|wheelchair|grand|parents|बुज़ुर्ग|आसान|ज्येष्ठ|सोपे|シニア|高齢|楽な/i,
  festival: /festival|utsav|celebrat|ganesh|wari|त्योहार|उत्सव|सण|祭/i,
  unesco: /unesco|world heritage|यूनेस्को|युनेस्को|विश्व धरोहर|जागतिक वारसा|世界遺産/i,
  offtopic: /stock|crypto|bitcoin|election|politic|python|javascript|homework|recipe for|cricket score|share market/i,
};
const CATEGORY = [[/fort|किल|गड|दुर्ग|城/i, 'forts'], [/beach|coast|sea\b|konkan|समुद्र|तट|किनार|कोकण|海|ビーチ/i, 'beaches'], [/cave|गुफ|लेणी|石窟/i, 'heritage'], [/tiger|safari|wildlife|animal|बाघ|वाघ|वन्य|トラ|動物/i, 'wildlife'], [/temple|pilgrim|darshan|spiritual|मंदिर|तीर्थ|दर्शन|寺|巡礼/i, 'spiritual'], [/hill|waterfall|nature|flower|monsoon|पहाड़|झरन|धबधब|निसर्ग|फूल|山|滝|花|自然/i, 'nature'], [/city|cities|museum|shopping|शहर|都市/i, 'city']];

const followFor = (id) => id ? [L(`Best time to visit ${N(BY_ID[id])}?`, `${N(BY_ID[id])} जाने का सबसे अच्छा समय?`, `${N(BY_ID[id])} ला जाण्याचा उत्तम काळ?`, `${N(BY_ID[id])}のベストシーズンは？`),
  L(`Weather at ${N(BY_ID[id])} now?`, `${N(BY_ID[id])} का मौसम?`, `${N(BY_ID[id])} चे हवामान?`, `${N(BY_ID[id])}の天気は？`),
  L(`Food near ${N(BY_ID[id])}?`, `${N(BY_ID[id])} में क्या खाएँ?`, `${N(BY_ID[id])} येथे काय खावे?`, `${N(BY_ID[id])}の郷土料理は？`)] : null;

const lastPlace = { id: null };
export function demoAnswer(v) {
  let ids = placesIn(v);
  const month = new Date().getMonth() + 1, cat = CATEGORY.find(([r]) => r.test(v))?.[1];
  const about = ids[0] || (/\b(it|there|that place)\b|वहाँ|तिथे|そこ/i.test(v) ? lastPlace.id : null);
  const p = about && BY_ID[about];
  const reply = (text, sites = [], steps = [], follow) => { if (sites[0]) lastPlace.id = sites[0]; return { text, sites: sites.slice(0, 4), steps, follow: follow || followFor(sites[0]) }; };
  const kb = (n) => L(`Matched ${n} curated record(s)`, `${n} रिकॉर्ड मिले`, `${n} नोंदी सापडल्या`, `${n}件の情報を照合`);

  if (RX.emergency.test(v)) return reply(L('In an emergency, call 112 right now and tell them where you are. Then alert site staff or the nearest police station.', 'आपात स्थिति में तुरंत 112 पर कॉल करें और अपना स्थान बताएँ। फिर स्थल कर्मचारियों या नज़दीकी पुलिस को सूचित करें।', 'आपत्कालीन स्थितीत त्वरित ११२ वर कॉल करा आणि ठिकाण सांगा. नंतर कर्मचारी किंवा जवळच्या पोलिसांना कळवा.', '緊急時はすぐに112に電話し、現在地を伝えてください。施設の係員や最寄りの警察にも知らせましょう。'), [], ['Safety protocol']);
  if (RX.offtopic.test(v)) return reply(L('I can only help with travel in Maharashtra. Ask me about caves, forts, the Konkan coast, wildlife, food or festivals.', 'मैं केवल महाराष्ट्र यात्रा में मदद कर सकता हूँ।', 'मी फक्त महाराष्ट्र पर्यटनाबद्दल मदत करू शकतो.', 'マハーラーシュトラの旅についてのみお答えします。'), [], ['Topic check'], null);
  if (RX.plan.test(v)) return { plan: true, ...reply(L('Great, I am opening the Trip Studio and building that route for you now.', 'बढ़िया, ट्रिप स्टूडियो में आपका रूट बना रहा हूँ।', 'छान, सहल स्टुडिओत तुमचा मार्ग तयार करतो.', '旅プランナーでルートを作成します。'), [], ['Intent: itinerary']) };

  if (RX.kumbh.test(v)) {
    const next = KUMBH.find(k => new Date(k.date + 'T23:59:59+05:30') > new Date());
    const list = KUMBH.map(k => `• ${date(k.date)}: ${k.label}`).join('\n');
    return reply(L(`The Nashik–Trimbakeshwar Simhastha Kumbh runs through 2026–28. Published key dates:\n${list}\n\n${next ? `Next up: ${next.label}.` : ''} Expect heavy crowds and traffic controls on bathing days. Please confirm with the official Kumbh authority.`,
      `नासिक–त्र्यंबकेश्वर सिंहस्थ कुंभ 2026–28 में है। प्रकाशित मुख्य तिथियाँ:\n${list}\n\nस्नान के दिनों में भारी भीड़ होगी। आधिकारिक सूचना से पुष्टि करें।`,
      `नाशिक–त्र्यंबकेश्वर सिंहस्थ कुंभमेळा २०२६–२८ दरम्यान आहे. प्रसिद्ध तारखा:\n${list}\n\nस्नानाच्या दिवशी मोठी गर्दी असेल. अधिकृत माहिती तपासा.`,
      `ナーシク〜トリンバケーシュワルのクンブ・メーラは2026〜28年です。公表されている主な日程：\n${list}\n\n沐浴日は大変混雑します。公式発表をご確認ください。`), ['nashik'], [kb(1), 'Kumbh calendar']);
  }
  if (RX.distance.test(v) && ids.length >= 2) {
    // keep the order the places appear in the question
    const [a, b] = ids, d = km(a, b), h = Math.max(1, Math.round(d / 45));
    return reply(L(`${N(BY_ID[a])} to ${N(BY_ID[b])} is roughly ${d} km by road, about ${h} hour(s) of driving. This is an estimate from map coordinates; check live traffic before you leave.`, `${N(BY_ID[a])} से ${N(BY_ID[b])} लगभग ${d} किमी, करीब ${h} घंटे। यह अनुमान है।`, `${N(BY_ID[a])} ते ${N(BY_ID[b])} अंदाजे ${d} किमी, सुमारे ${h} तास. हा अंदाज आहे.`, `${N(BY_ID[a])}から${N(BY_ID[b])}までは道路で約${d}km、車で約${h}時間です（推定値）。`), [a, b], [kb(2), 'Distance estimate']);
  }
  if (RX.weather.test(v) && !RX.when.test(v)) {
    const target = p || BY_ID.mumbai, w = state.weather[target.id];
    if (w) { const rain = Math.round(Math.max(...w.daily.precipitation_sum.slice(0, 3)));
      return reply(L(`Right now at ${N(target)}: ${w.temp}°C, ${WX(w.code)[1].toLowerCase()}, humidity ${w.hum}%, wind ${w.wind} km/h. Peak forecast rain over three days: ${rain} mm. ${rain > 15 ? 'Pack rain gear and watch for slippery steps.' : w.temp > 32 ? 'Carry water and visit early or late.' : 'Good conditions for sightseeing.'}`, `${N(target)} में अभी ${w.temp}°C, नमी ${w.hum}%, हवा ${w.wind} किमी/घंटा। तीन दिन में अधिकतम वर्षा ${rain} मिमी।`, `${N(target)} येथे सध्या ${w.temp}°C, आर्द्रता ${w.hum}%, वारा ${w.wind} किमी/तास. तीन दिवसांत कमाल पाऊस ${rain} मिमी.`, `現在の${N(target)}は${w.temp}°C、湿度${w.hum}%、風速${w.wind}km/h。今後3日の最大降水量は${rain}mmです。`), [target.id], ['Fetched live forecast', kb(1)]); }
  }
  if (p && RX.when.test(v)) return reply(L(`The most rewarding months for ${N(p)} are ${join(p.best.map(m => monthName(m)))}. ${p.tip}`, `${N(p)} के लिए सबसे अच्छे महीने: ${join(p.best.map(m => monthName(m)))}।`, `${N(p)} साठी उत्तम महिने: ${join(p.best.map(m => monthName(m)))}.`, `${N(p)}のおすすめの月は${join(p.best.map(m => monthName(m)))}です。`), [p.id], [kb(1), 'Season check']);
  if (p && RX.food.test(v)) return reply(L(`Around ${N(p)}, look for ${p.food}. Ask locally about vegetarian options and busy, freshly cooked places.`, `${N(p)} के आसपास चखें: ${p.food}।`, `${N(p)} परिसरात चाखा: ${p.food}.`, `${N(p)}周辺の味：${p.food}。`), [p.id], [kb(1)]);
  if (p && RX.reach.test(v)) return reply(L(`Getting to ${N(p)}: ${p.access}. ${p.tip} Please confirm current timings and services before travel.`, `${N(p)} कैसे पहुँचें: ${p.access}। यात्रा से पहले समय की पुष्टि करें।`, `${N(p)} ला कसे जावे: ${p.access}. प्रवासापूर्वी वेळा तपासा.`, `${N(p)}へのアクセス：${p.access}。最新の運行情報をご確認ください。`), [p.id], [kb(1), 'Access info']);
  if (RX.festival.test(v) && !p) {
    const up = [...FESTIVALS].sort((a, b) => Math.min(...a.months.map(m => (m - month + 12) % 12)) - Math.min(...b.months.map(m => (m - month + 12) % 12))).slice(0, 4);
    return reply(L('Coming up next:\n', 'आने वाले उत्सव:\n', 'पुढील उत्सव:\n', 'これからの祭り：\n') + up.map(f => `• ${f.name}: ${f.where} (${join(f.months.map(m => monthName(m)))})`).join('\n') + L('\n\nDates follow lunar calendars, so confirm each year.', '\n\nतिथियों की पुष्टि करें।', '\n\nतारखा तपासा.', '\n\n日程は毎年ご確認ください。'), up.map(f => f.place), ['Festival calendar']);
  }
  if (RX.unesco.test(v) && !p) return reply(L('Seven UNESCO World Heritage listings involve Maharashtra:\n', 'महाराष्ट्र से जुड़ी सात यूनेस्को धरोहरें:\n', 'महाराष्ट्राशी संबंधित सात युनेस्को वारसा स्थळे:\n', 'マハーラーシュトラに関わる世界遺産は7件です：\n') + UNESCO.map(u => `• ${u.name} (${u.y})`).join('\n'), ['ajanta', 'ellora', 'raigad', 'elephanta'], [kb(7)]);
  const nearby = cat && /\bnear\b|around|के पास|जवळ|近く/i.test(v);
  if (p && ids.length === 1 && !(cat && RX.seniors.test(v)) && !nearby) {
    const intro = p.blurb[state.lang];
    return reply(state.lang === 'en' ? `${intro}\n\n${p.history}\n\nDon’t miss: ${join(p.hl)}.\nTip: ${p.tip}` : `${intro}\n\n${L('', 'मुख्य आकर्षण', 'मुख्य आकर्षणे', '見どころ')}: ${join(p.hl)}`, [p.id], [kb(1), 'History & highlights']);
  }
  if (cat || RX.seniors.test(v)) {
    const easy = RX.seniors.test(v);
    let list = PLACES.filter(q => (!cat || q.themes.includes(cat)) && (!easy || q.effort === 1) && (!p || (q.id !== p.id && km(p.id, q.id) < 220)));
    const note = !list.length; if (note) list = PLACES.filter(q => !cat || q.themes.includes(cat)).sort((a, b) => a.effort - b.effort);
    list = list.sort((a, b) => (b.best.includes(month) - a.best.includes(month)) || (!!b.unesco - !!a.unesco)).slice(0, 4);
    const head = easy ? L(note ? 'These are the gentlest options:' : 'Easy-going choices with little climbing:', 'कम चढ़ाई वाले आसान विकल्प:', 'कमी चढणीचे सोपे पर्याय:', '歩きやすいおすすめ：') : L(`My top picks for ${monthName(month, 'long')}:`, `${monthName(month, 'long')} के लिए मेरी पसंद:`, `${monthName(month, 'long')} साठी निवडक:`, `${monthName(month, 'long')}のおすすめ：`);
    return reply(`${head}\n${list.map(q => `• ${N(q)}: ${state.lang === 'en' ? `${q.tagline}. ${easy ? q.tip : ''}` : q.blurb[state.lang]}`).join('\n')}`, list.map(q => q.id), [kb(list.length), easy ? 'Mobility filter' : 'Season ranking'],
      [L('Plan 3 days around these', 'इन पर 3 दिन की योजना', 'यावर ३ दिवसांची योजना', 'この中で3日間の旅程'), L('Which festivals are coming up?', 'आने वाले त्योहार कौन से हैं?', 'पुढील सण कोणते?', '近日の祭りは？')]);
  }
  if (RX.thanks.test(v)) return reply(L('You are welcome! Shall I plan a trip, or tell you what is at its best this month?', 'आपका स्वागत है! क्या यात्रा की योजना बनाऊँ?', 'आपले स्वागत! सहल आखू का?', 'どういたしまして。旅程を作りましょうか？'), [], ['Conversation']);
  if (RX.hello.test(v)) return reply(L('Namaskar! Tell me what you enjoy: history, forts, beaches, wildlife or pilgrimage? I will point you to the right places.', 'नमस्कार! आपको क्या पसंद है: इतिहास, किले, समुद्र, वन्यजीव या तीर्थ?', 'नमस्कार! तुम्हाला काय आवडते: इतिहास, किल्ले, समुद्र, वन्यजीव की तीर्थ?', 'ナマスカール！歴史、城塞、海、野生動物、巡礼のどれに興味がありますか？'), [], ['Conversation']);
  const picks = PLACES.filter(q => q.best.includes(month) && q.unesco).slice(0, 4);
  return reply(L(`I don’t have a curated answer for that yet. Here are strong choices for ${monthName(month, 'long')}; you can also ask about weather, distances, food, festivals or the Kumbh.`, `इसका उत्तर अभी मेरे पास नहीं है। ${monthName(month, 'long')} के लिए ये अच्छे विकल्प हैं।`, `याचे उत्तर सध्या माझ्याकडे नाही. ${monthName(month, 'long')} साठी हे चांगले पर्याय.`, `その質問にはまだ回答がありません。${monthName(month, 'long')}のおすすめをご紹介します。`), picks.map(q => q.id), ['No exact match', kb(picks.length)]);
}

/* ================= itinerary wording in four languages ================= */
export const words = {
  title: (p, part) => part ? L(`${N(p)}: go deeper`, `${N(p)}: और गहराई से`, `${N(p)}: अधिक सफर`, `${N(p)}をさらに深く`) : state.lang === 'en' ? `${N(p)}: ${p.tagline}` : N(p),
  why: (p) => p.blurb[state.lang],
  morning: (p, part) => { const h = p.hl[part ? 2 % p.hl.length : 0]; return L(`${part ? 'Explore' : 'Start early at'} ${h}.`, `सुबह ${h} से शुरुआत करें।`, `सकाळी ${h} पासून सुरुवात करा.`, `朝は${h}から。`); },
  afternoon: (p, part, easy) => { const h = p.hl[part ? 3 % p.hl.length : 1 % p.hl.length]; return L(`${h}${easy ? ', at a relaxed pace with rest breaks' : ''}.`, `${h} देखें${easy ? ', आराम के साथ' : ''}।`, `${h} पाहा${easy ? ', विश्रांती घेत' : ''}.`, `${h}を見学${easy ? '（休憩をはさんでゆっくり）' : ''}。`); },
  evening: (p, veg) => veg ? L('Vegetarian local dishes (confirm locally).', 'शाकाहारी स्थानीय भोजन (स्थानीय पुष्टि करें)।', 'शाकाहारी स्थानिक जेवण (खात्री करा).', '菜食の郷土料理（現地で確認）。') : L(`Taste ${p.food}.`, `चखें: ${p.food}।`, `चाखा: ${p.food}.`, `郷土の味：${p.food}。`),
  summary: (n, start, month, order) => { const route = order.map(i => N(BY_ID[i])).join(' → '); return L(`${n} day${n > 1 ? 's' : ''} from ${N(BY_ID[start])} in ${month}: ${route}.`, `${N(BY_ID[start])} से ${month} में ${n} दिन: ${route}।`, `${N(BY_ID[start])} येथून ${month} मध्ये ${n} दिवस: ${route}.`, `${N(BY_ID[start])}発・${month}の${n}日間：${route}`); },
  days: (n) => L(`${n} days`, `${n} दिन`, `${n} दिवस`, `${n}日間`),
  veg: () => L('Vegetarian', 'शाकाहारी', 'शाकाहारी', '菜食'),
  reasons: (a) => [
    L(`Scored ${a.allowed} of ${a.all} places on interests, season and distance from ${N(BY_ID[a.start])}.`, `रुचि, मौसम और दूरी के आधार पर ${a.all} में से ${a.allowed} स्थल परखे।`, `आवड, हंगाम व अंतरावरून ${a.all} पैकी ${a.allowed} ठिकाणे तपासली.`, `${a.all}か所中${a.allowed}か所を興味・季節・距離で評価しました。`),
    a.pace < 2 ? L(`Excluded ${a.all - a.allowed} places that need more effort than requested.`, `अधिक मेहनत वाले ${a.all - a.allowed} स्थल हटाए।`, `जास्त कष्टाची ${a.all - a.allowed} ठिकाणे वगळली.`, `体力的に難しい${a.all - a.allowed}か所を除外しました。`) : L('Included demanding trek forts because you are trek ready.', 'ट्रेक वाले किले शामिल किए।', 'ट्रेकचे किल्ले समाविष्ट केले.', '登山向けの城塞も含めました。'),
    L(`Optimised the visiting order to about ${a.total} road km.`, `क्रम को लगभग ${a.total} किमी तक अनुकूलित किया।`, `क्रम सुमारे ${a.total} किमीपर्यंत अनुकूल केला.`, `訪問順を最適化し、約${a.total}kmにしました。`),
    a.off ? L(`Flagged ${a.off} stop(s) outside their best season.`, `${a.off} स्थल का मौसम आदर्श नहीं है।`, `${a.off} ठिकाणी हंगाम आदर्श नाही.`, `${a.off}か所はベストシーズン外です。`) : L('Every stop is in a favourable season.', 'सभी स्थल अनुकूल मौसम में हैं।', 'सर्व ठिकाणे अनुकूल हंगामात आहेत.', 'すべての目的地が適した季節です。')],
  confirm: () => L('Confirm opening days, tickets and bookings through official channels.', 'खुलने के दिन, टिकट और बुकिंग आधिकारिक रूप से जाँचें।', 'वेळा, तिकिटे व आरक्षण अधिकृतपणे तपासा.', '営業日・チケット・予約は公式情報でご確認ください。'),
  offSeason: (p) => L(`${N(p)} is outside its best months: ${p.tip}`, `${N(p)} के लिए यह आदर्श महीना नहीं है।`, `${N(p)} साठी हा आदर्श महिना नाही.`, `${N(p)}はベストシーズン外です。`),
};

/* ================= photo matching against the reference library (runs in the browser) ================= */
const N8 = 16;
function signature(img) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
  // centre square crop so aspect ratio matters less
  const side = Math.min(img.width, img.height); x.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data, hist = new Float32Array(64), grid = new Float32Array(N8 * N8);
  for (let i = 0; i < 4096; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    hist[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)] += 1 / 4096;
    grid[Math.floor((i >> 6) / 4) * N8 + Math.floor((i % 64) / 4)] += (.3 * r + .59 * g + .11 * b) / 16;
  }
  const mean = grid.reduce((a, v) => a + v, 0) / grid.length; let norm = 0;
  for (let i = 0; i < grid.length; i++) { grid[i] -= mean; norm += grid[i] ** 2; }
  norm = Math.sqrt(norm) || 1; for (let i = 0; i < grid.length; i++) grid[i] /= norm;
  return { hist, grid };
}
const similarity = (a, b) => {
  let h = 0, s = 0;
  for (let i = 0; i < 64; i++) h += Math.min(a.hist[i], b.hist[i]);
  for (let i = 0; i < a.grid.length; i++) s += a.grid[i] * b.grid[i];
  return .45 * h + .55 * Math.max(0, s);
};
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
let library = null;
export async function loadLibrary(progress) {
  if (library) return library;
  const keys = Object.keys(PHOTOS), out = []; let done = 0;
  // small batches: the image host rate-limits bursts
  for (let i = 0; i < keys.length; i += 4) await Promise.all(keys.slice(i, i + 4).map(async k => {
    try { out.push({ key: k, sig: signature(await load(PHOTOS[k].s)) }); } catch { /* skip an unreachable reference */ }
    progress?.(++done, keys.length);
  }));
  if (out.length) library = out;
  return out;
}
const PLACE_OF = { gateway: 'mumbai', csmt: 'mumbai' };
export async function matchPhoto(src, progress) {
  const lib = await loadLibrary(progress), sig = signature(await load(src));
  const best = {};
  for (const r of lib) { const id = PLACE_OF[r.key] || r.key, s = similarity(sig, r.sig); if (!(best[id] >= s)) best[id] = s; }
  const ranked = Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, s]) => ({ id, score: Math.round(s * 100) }));
  const top = ranked[0], gap = top ? top.score - (ranked[1]?.score || 0) : 0;
  const confidence = !top ? 'low' : top.score >= 88 ? 'high' : top.score >= 62 && gap >= 8 ? 'medium' : 'low';
  return { ranked, confidence, size: lib.length };
}
