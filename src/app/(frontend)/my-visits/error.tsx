'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { buttonClass } from '@/components/zuri-controls'

export default function VisitsError({ reset }: { reset: () => void }) {
  const [message, setMessage] = useState('')
  const router = useRouter()
  async function signOut() {
    try {
      const response = await fetch('/zuri/session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ intent: 'logout' }),
      })
      if (!response.ok) throw new Error()
      router.refresh()
      reset()
    } catch { setMessage('Couldn’t sign out. Please try again.') }
  }
  return <main className="mx-auto grid max-w-lg gap-4 px-5 py-12">
    <h1 className="text-3xl font-semibold">My visits couldn’t load</h1>
    <p className="text-sm text-muted">Try again, or sign out to return to the account screen.</p>
    <div className="flex flex-wrap gap-3">
      <button className={buttonClass} onClick={reset}>Try again</button>
      <button className="min-h-11 px-3 text-sm font-semibold text-rose" onClick={signOut}>Sign out</button>
    </div>
    <p role="status" className="text-sm text-muted">{message}</p>
  </main>
}
