import type { Category, Item } from './supabase'

export type Suggestion = { name: string; qty?: number | null; unit?: string | null; tag: 'history' | 'common' }

// বাজারের সাধারণ আইটেম: [নাম, সাধারণ ইউনিট]
const COMMON: [string, string][] = [
  ['আলু', 'কেজি'], ['পেঁয়াজ', 'কেজি'], ['রসুন', 'গ্রাম'], ['আদা', 'গ্রাম'], ['কাঁচা মরিচ', 'গ্রাম'], ['শুকনা মরিচ', 'গ্রাম'],
  ['টমেটো', 'কেজি'], ['বেগুন', 'কেজি'], ['লাউ', 'পিস'], ['কুমড়া', 'কেজি'], ['পটল', 'কেজি'], ['করলা', 'কেজি'], ['ঢেঁড়স', 'কেজি'],
  ['ফুলকপি', 'পিস'], ['বাঁধাকপি', 'পিস'], ['গাজর', 'কেজি'], ['শসা', 'কেজি'], ['লেবু', 'হালি'], ['ধনেপাতা', 'বান্ডিল'], ['পুদিনা পাতা', 'বান্ডিল'],
  ['পালং শাক', 'বান্ডিল'], ['লাল শাক', 'বান্ডিল'], ['কলা', 'ডজন'], ['আপেল', 'কেজি'], ['কমলা', 'কেজি'], ['আঙুর', 'কেজি'], ['পেঁপে', 'পিস'], ['আম', 'কেজি'],
  ['চাল', 'কেজি'], ['মিনিকেট চাল', 'কেজি'], ['আটা', 'কেজি'], ['ময়দা', 'কেজি'], ['চিনি', 'কেজি'], ['লবণ', 'কেজি'], ['মসুর ডাল', 'কেজি'], ['মুগ ডাল', 'কেজি'],
  ['ছোলা', 'কেজি'], ['সয়াবিন তেল', 'লিটার'], ['সরিষার তেল', 'লিটার'], ['ঘি', 'গ্রাম'], ['চা পাতা', 'গ্রাম'], ['কফি', 'প্যাকেট'], ['সেমাই', 'প্যাকেট'], ['নুডলস', 'প্যাকেট'],
  ['হলুদ গুঁড়া', 'গ্রাম'], ['মরিচ গুঁড়া', 'গ্রাম'], ['ধনিয়া গুঁড়া', 'গ্রাম'], ['জিরা', 'গ্রাম'], ['এলাচ', 'গ্রাম'], ['দারুচিনি', 'গ্রাম'], ['লবঙ্গ', 'গ্রাম'], ['তেজপাতা', 'প্যাকেট'],
  ['ডিম', 'হালি'], ['দুধ', 'লিটার'], ['গুঁড়া দুধ', 'প্যাকেট'], ['দই', 'পিস'], ['মাখন', 'প্যাকেট'], ['পনির', 'প্যাকেট'], ['পাউরুটি', 'প্যাকেট'], ['বিস্কুট', 'প্যাকেট'],
  ['মুরগি', 'কেজি'], ['গরুর মাংস', 'কেজি'], ['খাসির মাংস', 'কেজি'], ['রুই মাছ', 'কেজি'], ['ইলিশ মাছ', 'কেজি'], ['তেলাপিয়া মাছ', 'কেজি'], ['চিংড়ি মাছ', 'কেজি'],
  ['সাবান', 'পিস'], ['ডিটারজেন্ট', 'প্যাকেট'], ['শ্যাম্পু', 'পিস'], ['টুথপেস্ট', 'পিস'], ['টিস্যু', 'প্যাকেট'], ['হ্যান্ডওয়াশ', 'পিস'], ['থালা ধোয়ার লিকুইড', 'পিস'], ['ময়লার ব্যাগ', 'প্যাকেট'],
]

export function suggest(q: string, items: Item[], cat: Category, limit = 6): Suggestion[] {
  const query = q.trim().toLowerCase()
  if (!query) return []
  const pending = new Set(items.filter(i => i.category_id === cat.id && !i.done && !i.hidden).map(i => i.name.trim().toLowerCase()))

  const hist = new Map<string, { name: string; qty: number | null; unit: string | null; count: number; last: string; same: boolean }>()
  items.forEach(i => {
    const k = i.name.trim().toLowerCase()
    const m = hist.get(k)
    if (!m) hist.set(k, { name: i.name.trim(), qty: i.qty, unit: i.unit, count: 1, last: i.created_at, same: i.category_id === cat.id })
    else {
      m.count++; m.same = m.same || i.category_id === cat.id
      if (i.created_at > m.last) { m.last = i.created_at; m.qty = i.qty; m.unit = i.unit }
    }
  })

  const rank = (n: string) => (n.toLowerCase().startsWith(query) ? 0 : n.toLowerCase().includes(query) ? 1 : 9)
  const ok = (n: string) => rank(n) < 9 && n.trim().toLowerCase() !== query && !pending.has(n.trim().toLowerCase())

  const fromHist: Suggestion[] = [...hist.values()]
    .filter(h => ok(h.name))
    .sort((a, b) => rank(a.name) - rank(b.name) || Number(b.same) - Number(a.same) || b.count - a.count || a.name.length - b.name.length)
    .map(h => ({ name: h.name, qty: h.qty, unit: h.unit, tag: 'history' as const }))

  const fromCommon: Suggestion[] = cat.has_units
    ? COMMON.filter(([n]) => ok(n) && !hist.has(n.toLowerCase()))
        .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].length - b[0].length)
        .map(([name, unit]) => ({ name, qty: 1, unit, tag: 'common' as const }))
    : []

  return [...fromHist, ...fromCommon].slice(0, limit)
}
