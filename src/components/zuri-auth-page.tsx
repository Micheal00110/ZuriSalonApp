'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AccountForm } from './zuri-controls'
import { outlineButton, softButton } from '@/lib/zuri-ui'

export function ZuriAuthPage({ register = false }: { register?: boolean }) {
  const [booking, setBooking] = useState('')
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('next')
    setBooking(value && /^\/book\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 106 ? value : '')
  }, [])
  const otherPage = register ? '/sign-in' : '/create-account'
  const title = register ? 'Create your account' : 'Welcome back'
  return <main className="mx-auto grid w-full max-w-[970px] gap-6 px-4 pb-12 pt-4 sm:px-8 sm:pt-7">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <Link href="/" className="flex min-h-11 items-center rounded-md text-3xl font-semibold tracking-[-.06em]" aria-label="Zuri home">zuri</Link>
      <Link href={booking || '/'} className={outlineButton}><span aria-hidden="true">←</span> {booking ? 'Back to booking' : 'Discover salons'}</Link>
    </header>
    <div className="grid gap-4 md:grid-cols-[.92fr_1.08fr]">
      <aside className="relative isolate hidden min-w-0 flex-col justify-end overflow-hidden rounded-[34px] bg-[#ead3e4] p-10 md:flex">
        <svg aria-hidden="true" viewBox="0 0 400 390" className="pointer-events-none absolute inset-x-0 top-0 -z-10 w-full text-[#ac628c]" fill="none">
          <ellipse cx="239" cy="150" rx="183" ry="75" transform="rotate(-44 239 150)" stroke="currentColor" />
          <ellipse cx="239" cy="150" rx="183" ry="75" transform="rotate(-18 239 150)" stroke="currentColor" />
          <ellipse cx="239" cy="150" rx="183" ry="75" transform="rotate(8 239 150)" stroke="currentColor" />
          <path d="M149 62v38m-19-19h38m149 146v44m-22-22h44" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <p className="max-w-[8ch] text-[44px] font-semibold leading-[1.05] tracking-[-.06em]">A little time for you.</p>
        <p className="mt-3 text-sm font-medium text-[#594153]">Nairobi salons, all in one place.</p>
      </aside>
      <section className="min-w-0 rounded-[34px] border border-line bg-white p-6 sm:p-9" aria-labelledby="auth-title">
        <p className="mb-3 text-sm font-semibold text-rose">Your Zuri account</p>
        <h1 id="auth-title" className="text-[34px] font-semibold leading-tight tracking-[-.04em] sm:text-[40px]">{title}</h1>
        <p className="mb-7 mt-2 text-sm text-muted">{register ? 'Book appointments and keep track of your visits.' : 'Sign in to see and manage your visits.'}</p>
        <AccountForm mode={register ? 'register' : 'login'} returnTo={booking || '/my-visits'} />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5">
          <p className="text-sm text-muted">{register ? 'Already have an account?' : 'New to Zuri?'}</p>
          <Link href={booking ? `${otherPage}?next=${encodeURIComponent(booking)}` : otherPage} className={softButton}>{register ? 'Sign in' : 'Create account'}</Link>
        </div>
      </section>
    </div>
  </main>
}
