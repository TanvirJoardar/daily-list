import { useState } from 'react'
import { Category, Item } from './supabase'
import { bn, dayKey, fmtDay, fmtMoney, fmtQty, fmtTime } from './format'


export default function History({ items, cats, onEdit }: { items: Item[]; cats: Category[]; onEdit: (i: Item) => void }) {
  const [days, setDays] = useState('30')
  const parsed = parseInt(days, 10)
  const n = !parsed || parsed < 1 ? 30 : Math.min(parsed, 3650)

  const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - (n - 1))
  const rows = items
    .filter(i => i.done && i.done_at && new Date(i.done_at) >= since)
    .sort((a, b) => (a.done_at! < b.done_at! ? 1 : -1))

  const groups: { key: string; iso: string; rows: Item[] }[] = []
  rows.forEach(i => {
    const k = dayKey(i.done_at!)
    const g = groups[groups.length - 1]
    if (g && g.key === k) g.rows.push(i); else groups.push({ key: k, iso: i.done_at!, rows: [i] })
  })
  const total = rows.reduce((s, i) => s + (i.price ?? 0), 0)
  const catOf = (id: string) => cats.find(c => c.id === id)
  const preset = (v: string, label: string) => (
    <button key={v} className={'chip' + (String(n) === v && days === v ? ' on' : '')} onClick={() => setDays(v)}>{label}</button>
  )

  return (
    <main className="body">
      <h2 className="hist-title">কেনাকাটার হিস্টরি</h2>
      <div className="chips">
        {preset('1', 'আজ')}
        {preset('7', 'সাপ্তাহিক')}
        {preset('30', 'মাসিক')}
      </div>
      <label className="days">
        কত দিনের হিস্টরি দেখতে চান?
        <span className="days-in">
          <input inputMode="numeric" value={days} onChange={e => setDays(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="30" aria-label="দিনের সংখ্যা" />
          <em>দিন</em>
        </span>
      </label>

      <div className="summary">
        <div><small>মোট খরচ</small><b>{fmtMoney(total)}</b></div>
        <div><small>কেনা আইটেম</small><b>{bn(rows.length)} টি</b></div>
        <div><small>সময়</small><b>{n === 1 ? 'আজ' : `${bn(n)} দিন`}</b></div>
      </div>

      {rows.length === 0 && <div className="empty"><div>🧾</div><p>এই সময়ে কিছু কেনা হয়নি।<br />লিস্টে কোনো আইটেম কেনা মার্ক করলে এখানে দেখা যাবে।</p></div>}

      {groups.map(g => {
        const sum = g.rows.reduce((s, i) => s + (i.price ?? 0), 0)
        return (
          <section key={g.key} className="day">
            <div className="day-head"><span>{fmtDay(g.iso)}</span>{sum > 0 && <b>{fmtMoney(sum)}</b>}</div>
            <ul className="items">
              {g.rows.map(i => (
                <li key={i.id} className="item hist" onClick={() => onEdit(i)}>
                  <span className="emo">{catOf(i.category_id)?.emoji ?? '🛒'}</span>
                  <div className="txt">
                    <span className="nm">{i.name}{i.qty != null && <span className="inline-q"> · {fmtQty(i.qty, i.unit)}</span>}</span>
                    <small>{fmtTime(i.done_at!)}</small>
                  </div>
                  {i.price != null ? <span className="price">{fmtMoney(i.price)}</span> : <span className="noprice">দাম নেই</span>}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <div className="spacer short" />
    </main>
  )
}
