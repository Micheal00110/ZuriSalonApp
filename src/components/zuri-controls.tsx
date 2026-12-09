'use client'

import { useActionState, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { visitAction } from '@/lib/zuri-actions'
import { outlineButton, primaryButton } from '@/lib/zuri-ui'

export const buttonClass = primaryButton
export const fieldClass = 'min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm'

export function SalonImage({ src, alt }: { src?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false)
  return <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-[#f1e4ed]">
    {src && !failed ? <Image fill src={src} alt={alt} sizes="(max-width: 680px) 90vw, 520px" className="object-cover" onError={() => setFailed(true)} />
      : <div className="grid h-full place-items-center p-4 text-sm text-muted">{failed ? 'Photo unavailable' : 'No photo yet'}</div>}
  </div>
}

export function ShareLink() {
  const [message, setMessage] = useState('')
  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: document.title, url })
      else { await navigator.clipboard.writeText(url); setMessage('Link copied.') }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setMessage('Copy the address from your browser to share it.')
    }
  }
  return <div><button type="button" className={outlineButton} onClick={share}>Share</button><span role="status" className="ml-2 text-sm text-muted">{message}</span></div>
}

export function VisitForm({ intent, id, children, label }: { intent: string; id?: { name: string; value: string }; children?: ReactNode; label: string }) {
  const [result, action, pending] = useActionState(visitAction, {})
  const router = useRouter()
  useEffect(() => { if (result.message) router.refresh() }, [result, router])
  return <form action={action} className="grid gap-2">
    <input type="hidden" name="intent" value={intent} />
    {id && <input type="hidden" name={id.name} value={id.value} />}
    {children}
    <button className={`${buttonClass} justify-self-start`} disabled={pending}>{pending ? 'Saving…' : label}</button>
    <p role="status" className="text-sm text-muted empty:hidden">{result.error ?? result.message}</p>
  </form>
}

export function AccountForm({ mode = 'login', returnTo = '/my-visits' }: { mode?: 'login' | 'register' | 'logout'; returnTo?: string }) {
  const register = mode === 'register'
  const signedIn = mode === 'logout'
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [phoneOptIn, setPhoneOptIn] = useState(false)
  const router = useRouter()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      const response = await fetch('/zuri/session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: mode,
          email: data.get('email'),
          password: data.get('password'),
          invite: data.get('invite'),
          serviceInterests: register ? data.getAll('serviceInterests') : [],
          phoneContactConsent: register && phoneOptIn,
          phone: register && phoneOptIn ? data.get('phone') : undefined,
        }),
      })
      const result = await response.json()
      if (!response.ok) setError(result.error ?? 'Please try again.')
      else if (signedIn) router.refresh()
      else { window.location.assign(returnTo); return }
    } catch { setError('We couldn’t reach Zuri. Please try again.') }
    finally { setPending(false) }
  }
  return <form method="post" onSubmit={submit} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3" aria-busy={pending}>
    {!signedIn && <>
      <label className="grid min-w-0 gap-1.5 text-sm font-medium">Email <input className={fieldClass} type="email" name="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} /></label>
      <div className="grid gap-1.5">
        <label htmlFor="zuri-password" className="text-sm font-medium">Password</label>
        <div className="flex min-w-0 rounded-xl border border-line bg-white focus-within:border-rose">
          <input id="zuri-password" aria-describedby={register ? 'zuri-password-hint' : undefined} className="min-h-11 w-0 min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" type={showPassword ? 'text' : 'password'} name="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} />
          <button type="button" className="min-h-11 min-w-14 rounded-xl px-3 text-sm font-semibold text-rose hover:bg-[#f8eff4]" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-controls="zuri-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button>
        </div>
        {register && <p id="zuri-password-hint" className="text-sm text-muted">Use at least 8 characters.</p>}
      </div>
      {register && <>
        <fieldset className="grid min-w-0 gap-2">
          <legend className="text-sm font-medium">What services interest you? <span className="font-normal text-muted">(optional)</span></legend>
          <div className="flex flex-wrap gap-2">
            {['Hair', 'Nails', 'Spa'].map((interest) => <label key={interest} className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm">
              <input type="checkbox" name="serviceInterests" value={interest} className="size-4 accent-rose" />{interest}
            </label>)}
          </div>
        </fieldset>
        <fieldset className="grid min-w-0 gap-2">
          <legend className="text-sm font-medium">Phone contact <span className="font-normal text-muted">(optional)</span></legend>
          <label className="flex items-start gap-2 text-sm leading-relaxed">
            <input type="checkbox" checked={phoneOptIn} onChange={(event) => setPhoneOptIn(event.target.checked)} className="mt-1 size-4 accent-rose" />
            <span>I agree to be contacted by phone about my Zuri account and services.</span>
          </label>
          {phoneOptIn && <label className="grid min-w-0 gap-1.5 text-sm font-medium">Phone number
            <input className={fieldClass} type="tel" name="phone" autoComplete="tel" placeholder="+254712345678" required maxLength={16} pattern="\+[1-9][0-9]{7,14}" />
          </label>}
        </fieldset>
        <label className="grid min-w-0 gap-1 text-sm">Invitation code (optional)<input className={fieldClass} name="invite" maxLength={36} /></label>
      </>}
    </>}
    <button className={signedIn ? outlineButton : `${buttonClass} mt-2 w-full`} disabled={pending}>{pending ? 'Please wait…' : signedIn ? 'Sign out' : register ? 'Create account' : 'Sign in'}</button>
    <p role="status" className="text-sm text-rose empty:hidden">{error}</p>
  </form>
}
