import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, Category, Item } from './supabase'
import Auth from './Auth'
import { EMOJIS, UNITS, bn, fmtMoney, fmtQty } from './format'
import { ItemDialog, PriceDialog, QtyUnit } from './Parts'
import History from './History'
import { Suggestion, suggest } from './suggest'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) return <div className="center">লোড হচ্ছে…</div>
  return session ? <Lists session={session} /> : <Auth />
}

function Lists({ session }: { session: Session }) {
  const me = (session.user.user_metadata?.name as string) || session.user.email?.split('@')[0] || 'কেউ'
  const [cats, setCats] = useState<Category[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [live, setLive] = useState(false)
  const [err, setErr] = useState('')
  const [page, setPage] = useState<'list' | 'history'>('list')
  const [pricing, setPricing] = useState<Item | null>(null)
  const [editItem, setEditItem] = useState<Item | null>(null)

  const load = useCallback(async () => {
    const [c, i] = await Promise.all([
      supabase.from('categories').select('*').order('position').order('created_at'),
      supabase.from('items').select('*').order('created_at'),
    ])
    const e = (c.error || i.error) as { message?: string; code?: string } | null
    if (e) { console.error('Supabase error:', c.error, i.error); setErr(`ডেটা লোড করা যায়নি: ${e.message ?? 'অজানা এরর'}${e.code ? ` (${e.code})` : ''}`); return }
    setErr('')
    setCats(c.data as Category[]); setItems(i.data as Item[])
  }, [])

  useEffect(() => {
    load()
    const ch = supabase.channel('bazar-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, load)
      .subscribe(s => setLive(s === 'SUBSCRIBED'))
    return () => { supabase.removeChannel(ch) }
  }, [load])

  useEffect(() => {
    if (cats.length && !cats.some(c => c.id === active)) setActive(cats[0].id)
  }, [cats, active])

  const cat = cats.find(c => c.id === active)
  const list = items.filter(i => i.category_id === active && !i.hidden)
  const pending = list.filter(i => !i.done)
  const done = list.filter(i => i.done)

  async function run(p: PromiseLike<{ error: unknown }>) {
    const { error } = await p
    if (error) setErr('সেভ করা যায়নি। আবার চেষ্টা করুন।')
    await load()
  }
  // কেনা মার্ক করলে দাম জিজ্ঞাসা; আনচেক করলে কেনার তথ্য মুছে যায়
  const toggle = (i: Item) => i.done
    ? run(supabase.from('items').update({ done: false, done_by: null, done_at: null, price: null }).eq('id', i.id))
    : setPricing(i)
  const confirmBuy = (i: Item, price: number | null) => {
    setPricing(null)
    return run(supabase.from('items').update({ done: true, done_by: me, done_at: new Date().toISOString(), price }).eq('id', i.id))
  }
  // কেনা আইটেম লিস্ট থেকে সরে যায়, কিন্তু হিস্টরিতে থাকে
  const remove = (i: Item) => i.done
    ? run(supabase.from('items').update({ hidden: true }).eq('id', i.id))
    : run(supabase.from('items').delete().eq('id', i.id))
  const clearDone = () => run(supabase.from('items').update({ hidden: true }).eq('category_id', active!).eq('done', true))
  const saveItem = (patch: Partial<Item>) => { const id = editItem!.id; setEditItem(null); return run(supabase.from('items').update(patch).eq('id', id)) }
  const deleteItem = () => { const id = editItem!.id; setEditItem(null); return run(supabase.from('items').delete().eq('id', id)) }
  const countOf = (id: string) => items.filter(i => i.category_id === id && !i.done && !i.hidden).length

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>🛒 বাজারের লিস্ট</h1>
          <span className="who"><i className={live ? 'dot on' : 'dot'} />{live ? 'লাইভ' : 'সংযোগ হচ্ছে'} · {me}</span>
        </div>
        <button className="ghost" onClick={() => supabase.auth.signOut()}>লগআউট</button>
      </header>

      <div className="nav" role="tablist">
        <button role="tab" aria-selected={page === 'list'} className={page === 'list' ? 'on' : ''} onClick={() => setPage('list')}>📝 লিস্ট</button>
        <button role="tab" aria-selected={page === 'history'} className={page === 'history' ? 'on' : ''} onClick={() => setPage('history')}>🧾 হিস্টরি</button>
      </div>

      {page === 'list' && <div className="tabs-row"><nav className="tabs" aria-label="ক্যাটাগরি">
        {cats.map(c => (
          <button key={c.id} className={'tab' + (c.id === active ? ' on' : '')} onClick={() => setActive(c.id)}>
            <span>{c.emoji}</span> {c.name}
            {countOf(c.id) > 0 && <b>{bn(countOf(c.id))}</b>}
          </button>
        ))}
      </nav>
        <button className="add-cat" onClick={() => setEditing('new')} aria-label="নতুন লিস্ট" title="নতুন লিস্ট">＋</button>
      </div>}

      {err && <p className="err banner" onClick={() => setErr('')}>{err}</p>}

      {page === 'history' ? (
        <History items={items} cats={cats} onEdit={setEditItem} />
      ) : cat ? (
        <main className="body">
          <div className="cat-head">
            <h2>{cat.emoji} {cat.name}</h2>
            <button className="ghost small" onClick={() => setEditing(cat)}>✎ এডিট</button>
          </div>

          {list.length === 0 && <div className="empty"><div>{cat.emoji}</div><p>এই লিস্টে কিছু নেই।<br />নিচের ঘরে প্রথম আইটেমটি যোগ করুন।</p></div>}

          <ul className="items">
            {pending.map(i => <Row key={i.id} item={i} onToggle={toggle} onEdit={setEditItem} onDelete={remove} />)}
          </ul>

          {done.length > 0 && (
            <>
              <div className="done-head">
                <span>কেনা হয়েছে ({bn(done.length)})</span>
                <button className="link small" onClick={clearDone}>লিস্ট থেকে সরান</button>
              </div>
              <ul className="items">
                {done.map(i => <Row key={i.id} item={i} onToggle={toggle} onEdit={setEditItem} onDelete={remove} />)}
              </ul>
            </>
          )}
          <div className="spacer" />
          <AddItem cat={cat} me={me} allItems={items} onAdded={load} onError={() => setErr('আইটেম যোগ করা যায়নি।')} />
        </main>
      ) : (
        <div className="empty"><div>📝</div><p>কোনো লিস্ট নেই। উপরের ＋ বাটন চেপে নতুন লিস্ট বানান।</p></div>
      )}

      {pricing && <PriceDialog item={pricing} onSave={p => confirmBuy(pricing, p)} onSkip={() => confirmBuy(pricing, null)} onClose={() => setPricing(null)} />}
      {editItem && <ItemDialog key={editItem.id} item={editItem} cat={cats.find(c => c.id === editItem.category_id)} onSave={saveItem} onDelete={deleteItem} onClose={() => setEditItem(null)} />}

      {editing && (
        <CategoryDialog
          cat={editing === 'new' ? null : editing}
          position={cats.length}
          onClose={() => setEditing(null)}
          onSaved={async (id) => { setEditing(null); await load(); if (id) setActive(id) }}
        />
      )}
    </div>
  )
}

function Row({ item, onToggle, onEdit, onDelete }: { item: Item; onToggle: (i: Item) => void; onEdit: (i: Item) => void; onDelete: (i: Item) => void }) {
  const q = fmtQty(item.qty, item.unit)
  return (
    <li className={'item' + (item.done ? ' done' : '')}>
      <button className="chk" onClick={() => onToggle(item)} aria-label={item.done ? 'আবার লিস্টে নিন' : 'কেনা হয়েছে'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </button>
      <div className="txt" role="button" tabIndex={0} onClick={() => onEdit(item)} onKeyDown={e => e.key === 'Enter' && onEdit(item)} aria-label={`${item.name} এডিট করুন`}>
        <span className="nm">{item.name}</span>
      </div>
      {q && <span className="qty">{q}</span>}
      {item.done && item.price != null && <span className="price">{fmtMoney(item.price)}</span>}
      <button className="x" onClick={() => onDelete(item)} aria-label={item.done ? 'লিস্ট থেকে সরান' : 'মুছুন'}>×</button>
    </li>
  )
}

function AddItem({ cat, me, allItems, onAdded, onError }: { cat: Category; me: string; allItems: Item[]; onAdded: () => void; onError: () => void }) {
  const [name, setName] = useState('')
  const [qty, setQty] = useState('')
  const [unit, setUnit] = useState(UNITS[0])
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(false)
  const [hi, setHi] = useState(-1)
  const sugg = useMemo(() => (focus ? suggest(name, allItems, cat) : []), [name, focus, allItems, cat])

  function pick(sg: Suggestion) {
    setName(sg.name); setHi(-1)
    if (cat.has_units && sg.unit) { setQty(String(sg.qty ?? 1)); setUnit(sg.unit); setOpen(true) }
  }
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (!sugg.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => (h + 1) % sugg.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => (h <= 0 ? sugg.length - 1 : h - 1)) }
    else if (e.key === 'Enter' && hi >= 0) { e.preventDefault(); pick(sugg[hi]) }
    else if (e.key === 'Escape') setFocus(false)
  }
  const mark = (n: string) => {
    const i = n.toLowerCase().indexOf(name.trim().toLowerCase())
    if (i < 0) return n
    const L = name.trim().length
    return <>{n.slice(0, i)}<b>{n.slice(i, i + L)}</b>{n.slice(i + L)}</>
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const n = qty.trim() === '' ? null : Number(qty)
    const { error } = await supabase.from('items').insert({
      category_id: cat.id, name: name.trim(), added_by: me,
      qty: cat.has_units && n != null && !isNaN(n) ? n : null,
      unit: cat.has_units && n != null && !isNaN(n) ? unit : null,
    })
    if (error) onError()
    setName(''); setQty(''); setHi(-1); onAdded()
  }

  const preview = cat.has_units && qty !== '' && !isNaN(Number(qty)) ? fmtQty(Number(qty), unit) : ''

  return (
    <form className="add" onSubmit={submit}>
      {cat.has_units && open && <QtyUnit qty={qty} unit={unit} setQty={setQty} setUnit={setUnit} />}
      <div className="field-wrap">
        {sugg.length > 0 && (
          <ul className="sugg" role="listbox" onMouseDown={e => e.preventDefault()}>
            {sugg.map((sg, i) => (
              <li key={sg.name}>
                <button type="button" role="option" aria-selected={i === hi} className={i === hi ? 'hi' : ''} onClick={() => pick(sg)}>
                  <span className="sg-name">{mark(sg.name)}</span>
                  <small>{sg.tag === 'history' ? '↺ আগে ছিল' : ''}{cat.has_units && sg.unit ? `${sg.tag === 'history' ? ' · ' : ''}${sg.qty ?? 1} ${sg.unit}` : ''}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="field">
        <input value={name} onChange={e => { setName(e.target.value); setHi(-1) }} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 120)} onKeyDown={onKey} autoComplete="off" placeholder={`${cat.name}-এ কী যোগ করবেন?`} maxLength={80} enterKeyHint="done" />
        {cat.has_units && (
          <button type="button" className={'qbtn' + (open || qty ? ' on' : '')} onClick={() => setOpen(o => !o)} aria-label="পরিমাণ ও ইউনিট">
            {preview || '⚖︎'}
          </button>
        )}
        <button className="primary add-btn" disabled={!name.trim()}>যোগ</button>
      </div>
    </form>
  )
}

function CategoryDialog({ cat, position, onClose, onSaved }: { cat: Category | null; position: number; onClose: () => void; onSaved: (id?: string) => void }) {
  const [name, setName] = useState(cat?.name ?? '')
  const [emoji, setEmoji] = useState(cat?.emoji ?? EMOJIS[0])
  const [hasUnits, setHasUnits] = useState(cat?.has_units ?? true)
  const [confirmDel, setConfirmDel] = useState(false)
  const [busy, setBusy] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    const row = { name: name.trim(), emoji, has_units: hasUnits }
    if (cat) {
      await supabase.from('categories').update(row).eq('id', cat.id)
      onSaved()
    } else {
      const { data } = await supabase.from('categories').insert({ ...row, position }).select('id').single()
      onSaved(data?.id)
    }
  }
  async function del() {
    if (!cat) return
    setBusy(true)
    await supabase.from('categories').delete().eq('id', cat.id)
    onSaved()
  }

  return (
    <div className="overlay" onClick={onClose}>
      <form className="sheet" onClick={e => e.stopPropagation()} onSubmit={save}>
        <h3>{cat ? 'লিস্ট এডিট করুন' : 'নতুন লিস্ট'}</h3>
        <label>নাম
          <input value={name} onChange={e => setName(e.target.value)} placeholder="যেমন: মাসের বাজার" maxLength={30} autoFocus />
        </label>
        <div className="row-label">আইকন</div>
        <div className="emojis">
          {EMOJIS.map(em => <button type="button" key={em} className={'em' + (emoji === em ? ' on' : '')} onClick={() => setEmoji(em)}>{em}</button>)}
        </div>
        <label className="switch">
          <input type="checkbox" checked={hasUnits} onChange={e => setHasUnits(e.target.checked)} />
          <span>
            <b>পরিমাণ ও ইউনিট থাকবে</b>
            <small>বাজারের জন্য অন করুন (কেজি, গ্রাম, পিস, হালি, ডজন, লিটার…)</small>
          </span>
        </label>
        <button className="primary" disabled={!name.trim() || busy}>সেভ করুন</button>
        {cat && !confirmDel && <button type="button" className="danger" onClick={() => setConfirmDel(true)}>এই লিস্ট মুছুন</button>}
        {cat && confirmDel && <button type="button" className="danger solid" onClick={del}>হ্যাঁ, লিস্ট ও সব আইটেম মুছে ফেলুন</button>}
        <button type="button" className="link" onClick={onClose}>বাতিল</button>
      </form>
    </div>
  )
}
