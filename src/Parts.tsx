import { FormEvent, useState } from 'react'
import { Category, Item } from './supabase'
import { QTY_PRESETS, UNITS, chipLabel, dayKey, fmtMoney, fmtQty } from './format'

export function QtyUnit({ qty, unit, setQty, setUnit }: { qty: string; unit: string; setQty: (v: string) => void; setUnit: (v: string) => void }) {
  const preview = qty !== '' && !isNaN(Number(qty)) ? fmtQty(Number(qty), unit) : ''
  return (
    <div className="picker">
      <div className="row-label">পরিমাণ {preview && <b>{preview}</b>}</div>
      <div className="chips">
        {QTY_PRESETS.map(p => (
          <button type="button" key={p} className={'chip' + (qty !== '' && Number(qty) === p ? ' on' : '')} onClick={() => setQty(String(p))}>{chipLabel(p)}</button>
        ))}
        <input className="qin" inputMode="decimal" value={qty} onChange={e => setQty(e.target.value.replace(/[^\d.]/g, ''))} placeholder="অন্য" aria-label="পরিমাণ লিখুন" />
      </div>
      <div className="row-label">ইউনিট</div>
      <div className="chips scroll">
        {UNITS.map(u => <button type="button" key={u} className={'chip' + (unit === u ? ' on' : '')} onClick={() => setUnit(u)}>{u}</button>)}
      </div>
    </div>
  )
}

// কেনা মার্ক করার সময় দাম জিজ্ঞাসা
export function PriceDialog({ item, onSave, onSkip, onClose }: { item: Item; onSave: (price: number) => void; onSkip: () => void; onClose: () => void }) {
  const [v, setV] = useState('')
  const n = Number(v)
  const ok = v !== '' && !isNaN(n) && n >= 0
  function submit(e: FormEvent) { e.preventDefault(); if (ok) onSave(n) }
  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <h3>কত টাকায় কিনলেন?</h3>
        <p className="hint"><b>{item.name}</b>{item.qty != null ? ` · ${fmtQty(item.qty, item.unit)}` : ''}<br />কেনার তারিখ ও সময় নিজে থেকেই সেভ হবে।</p>
        <div className="money">
          <span>৳</span>
          <input autoFocus inputMode="decimal" value={v} onChange={e => setV(e.target.value.replace(/[^\d.]/g, ''))} placeholder="যেমন: 120" aria-label="দাম" />
        </div>
        <button className="primary" disabled={!ok}>দাম সেভ করুন</button>
        <button type="button" className="ghost" onClick={onSkip}>স্কিপ করুন</button>
        <button type="button" className="link" onClick={onClose}>বাতিল (কেনা হয়নি)</button>
      </form>
    </div>
  )
}

// আইটেম এডিট
export function ItemDialog({ item, cat, onSave, onDelete, onClose }: {
  item: Item; cat?: Category
  onSave: (patch: Partial<Item>) => void; onDelete: () => void; onClose: () => void
}) {
  const [name, setName] = useState(item.name)
  const [qty, setQty] = useState(item.qty == null ? '' : String(item.qty))
  const [unit, setUnit] = useState(item.unit ?? UNITS[0])
  const [price, setPrice] = useState(item.price == null ? '' : String(item.price))
  const origDay = item.done_at ? dayKey(item.done_at) : ''
  const [day, setDay] = useState(origDay)
  const [confirmDel, setConfirmDel] = useState(false)
  const showUnits = !!cat?.has_units

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const q = qty.trim() === '' || isNaN(Number(qty)) ? null : Number(qty)
    const patch: Partial<Item> = { name: name.trim() }
    if (showUnits) { patch.qty = q; patch.unit = q == null ? null : unit }
    if (item.done) {
      patch.price = price.trim() === '' || isNaN(Number(price)) ? null : Number(price)
      if (day && day !== origDay) patch.done_at = new Date(day + 'T12:00:00').toISOString()
    }
    onSave(patch)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <h3>আইটেম এডিট করুন</h3>
        <label>নাম
          <input value={name} onChange={e => setName(e.target.value)} maxLength={80} />
        </label>
        {showUnits && <QtyUnit qty={qty} unit={unit} setQty={setQty} setUnit={setUnit} />}
        {item.done && (
          <>
            <label>কত টাকায় কিনেছেন (৳)
              <input inputMode="decimal" value={price} onChange={e => setPrice(e.target.value.replace(/[^\d.]/g, ''))} placeholder="দাম দেওয়া হয়নি" />
            </label>
            <label>কেনার তারিখ
              <input type="date" value={day} onChange={e => setDay(e.target.value)} />
            </label>
          </>
        )}
        <button className="primary" disabled={!name.trim()}>সেভ করুন</button>
        {!confirmDel && <button type="button" className="danger" onClick={() => setConfirmDel(true)}>আইটেমটি মুছুন{item.done ? ' (হিস্টরি থেকেও যাবে)' : ''}</button>}
        {confirmDel && <button type="button" className="danger solid" onClick={onDelete}>হ্যাঁ, মুছে ফেলুন</button>}
        <button type="button" className="link" onClick={onClose}>বাতিল</button>
      </form>
    </div>
  )
}

export const priceLabel = (p: number | null) => (p == null ? '' : fmtMoney(p))
