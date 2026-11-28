import { FormEvent, useState } from 'react'
import { supabase } from './supabase'

export default function Auth() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg('')
    if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg('ইমেইল বা পাসওয়ার্ড ঠিক নয়। আবার চেষ্টা করুন।')
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() } } })
      if (error) setMsg(error.message.includes('least') ? 'পাসওয়ার্ড কমপক্ষে 6 অক্ষরের হতে হবে।' : 'অ্যাকাউন্ট খোলা যায়নি: ' + error.message)
      else if (!data.session) setMsg('আপনার ইমেইলে একটি কনফার্মেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে তারপর লগইন করুন।')
    }
    setBusy(false)
  }

  return (
    <main className="auth">
      <div className="auth-logo">🛒</div>
      <h1>বাজারের লিস্ট</h1>
      <p className="sub">আপনার নিজের প্রাইভেট লিস্ট। শুধু আপনিই দেখতে পারবেন।</p>
      <form onSubmit={submit} className="card">
        {mode === 'up' && (
          <label>আপনার নাম
            <input value={name} onChange={e => setName(e.target.value)} placeholder="যেমন: তানভীর" required maxLength={30} />
          </label>
        )}
        <label>ইমেইল
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" />
        </label>
        <label>পাসওয়ার্ড
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="কমপক্ষে 6 অক্ষর" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
        </label>
        {msg && <p className="err">{msg}</p>}
        <button className="primary" disabled={busy}>{busy ? 'অপেক্ষা করুন…' : mode === 'in' ? 'লগইন করুন' : 'অ্যাকাউন্ট খুলুন'}</button>
      </form>
      <button className="link" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg('') }}>
        {mode === 'in' ? 'নতুন? অ্যাকাউন্ট খুলুন' : 'আগেই অ্যাকাউন্ট আছে? লগইন করুন'}
      </button>
    </main>
  )
}
