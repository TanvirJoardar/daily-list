export const UNITS = ['কেজি', 'গ্রাম', 'পোয়া', 'লিটার', 'মিলি', 'পিস', 'হালি', 'ডজন', 'প্যাকেট', 'বান্ডিল']
export const QTY_PRESETS = [0.25, 0.5, 1, 1.5, 2, 3, 5, 10]
export const EMOJIS = ['🥬', '🛒', '🍎', '🐟', '🥩', '🥛', '🧂', '🏠', '💊', '🧴', '🍞', '🎁', '👶', '🐈', '🔧', '📦']

// সংখ্যা সবসময় ইংরেজিতে দেখানো হয়
export const bn = (v: string | number) => String(v)

export function fmtQty(qty: number | null, unit: string | null): string {
  if (qty == null) return ''
  const q = String(+qty.toFixed(2))
  return unit ? `${q} ${unit}` : q
}

export const chipLabel = (q: number) => String(q)

export const fmtMoney = (n: number) => '৳' + bn(+n.toFixed(2))
export const dayKey = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('bn-BD-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('bn-BD-u-nu-latn', { hour: 'numeric', minute: '2-digit' })
