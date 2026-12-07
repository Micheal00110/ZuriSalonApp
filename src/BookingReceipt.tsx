import { useEffect, useId, useRef, useState } from 'react'
import ReceiptPrinter, { TornReceipt } from '@/components/kokonutui/receipt-printer'

export type ReceiptSnapshot = {
  reference: string
  salon: string
  area: string
  service: string
  clientName?: string
  appointment: string
  total: number
  deposit: number
  sample?: boolean
}

type BookingReceiptProps = ReceiptSnapshot & {
  autoPrint?: boolean
  archived?: boolean
  saved?: boolean
  historyHref?: string
  onTear?: () => void
}

const amount = (value: number) => `KSh ${value.toLocaleString('en-KE')}`

export function BookingReceipt({ reference, salon, area, service, clientName, appointment, total, deposit, sample = false, autoPrint = false, archived = false, saved = false, historyHref, onTear }: BookingReceiptProps) {
  const [view, setView] = useState<'details' | 'paper'>(archived || autoPrint ? 'paper' : 'details')
  const [paperOpened, setPaperOpened] = useState(false)
  const [shareStatus, setShareStatus] = useState('')
  const [showCopy, setShowCopy] = useState(false)
  const id = useId()
  const copyRef = useRef<HTMLTextAreaElement>(null)
  const paperProps = {
    merchant: salon, order: reference, date: appointment,
    items: [{ name: service, quantity: 1, price: total }],
    tax: 0, currency: 'KSh ', receiptNote: 'Booking preview · not proof of payment',
  }
  const receiptText = [
    `${salon} · ${sample ? 'Sample booking receipt' : 'Booking receipt'}`,
    `Reference: ${reference}`,
    clientName && `Client: ${clientName}`,
    `Service: ${service}`,
    `Appointment: ${appointment}`,
    `Location: ${area}`,
    `Service total: ${amount(total)}`,
    `Estimated deposit: ${amount(deposit)}`,
    `Estimated balance: ${amount(total - deposit)}`,
    'Booking preview only · not proof of payment.',
  ].filter(Boolean).join('\n')

  useEffect(() => {
    if (showCopy) {
      copyRef.current?.focus()
      copyRef.current?.select()
    }
  }, [showCopy])

  const shareReceipt = async () => {
    setShareStatus('')
    setShowCopy(false)
    if (navigator.share) {
      try {
        await navigator.share({ title: `${salon} booking receipt`, text: receiptText })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error()
      await navigator.clipboard.writeText(receiptText)
      setShareStatus('Receipt details copied.')
    } catch {
      setShowCopy(true)
      setShareStatus('Copy the selected receipt details to share them.')
    }
  }

  return <section aria-label="Booking receipt" className="mt-4 grid items-start gap-4 sm:mt-5 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] print:mt-0 print:block">
    <div role="group" aria-label="Receipt view" className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-[#f0e6ed] p-1 sm:hidden print:hidden">
      {([{ value: 'details', label: 'Details' }, { value: 'paper', label: 'Paper slip' }] as const).map(({ value, label }) => (
        <button key={value} type="button" aria-controls={`${id}-${value}`} aria-pressed={view === value}
          onClick={() => { setView(value); if (value === 'paper') setPaperOpened(true) }}
          className={`min-h-11 rounded-xl px-3 text-sm font-semibold ${view === value ? 'bg-white text-ink shadow-sm' : 'text-muted hover:bg-white/60'}`}>
          {label}
        </button>
      ))}
    </div>
    <article id={`${id}-details`} className={`${view === 'paper' ? 'hidden sm:block' : ''} min-w-0 rounded-[24px] border border-line bg-white p-4 sm:p-6 print:block print:break-inside-avoid print:rounded-none print:border-0 print:p-0 print:text-black`}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[25px] font-semibold tracking-[-.06em]">zuri</span>
        <span className="rounded-full bg-[#f5e9ef] px-3 py-1.5 text-xs font-semibold text-rose print:p-0 print:text-black">{sample ? 'Sample' : 'Preview'} · no payment taken</span>
      </header>
      <h1 className="mt-5 text-[28px] font-semibold leading-tight tracking-[-.03em]">Booking receipt</h1>
      <p className="mt-1 text-sm text-muted print:text-black">Reference <span className="font-mono">{reference}</span></p>
      <dl className="mt-5 grid gap-3 border-y border-dashed border-line py-4 text-sm print:border-black">
        <div><dt className="text-muted print:text-black">Salon</dt><dd className="mt-0.5 break-words font-semibold">{salon} · {area}</dd></div>
        {clientName && <div><dt className="text-muted print:text-black">Client</dt><dd className="mt-0.5 break-words font-semibold">{clientName}</dd></div>}
        <div><dt className="text-muted print:text-black">Appointment</dt><dd className="mt-0.5 font-semibold">{appointment}</dd></div>
        <div><dt className="text-muted print:text-black">Service</dt><dd className="mt-0.5 break-words font-semibold">{service}</dd></div>
      </dl>
      <dl className="mt-4 grid gap-2 text-sm">
        <div className="flex justify-between gap-3"><dt>Service total</dt><dd className="shrink-0 font-semibold tabular-nums">{amount(total)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Estimated deposit</dt><dd className="shrink-0 tabular-nums">{amount(deposit)}</dd></div>
        <div className="flex justify-between gap-3"><dt>Estimated balance</dt><dd className="shrink-0 tabular-nums">{amount(total - deposit)}</dd></div>
      </dl>
    </article>
    <div id={`${id}-paper`} className={`${view === 'details' ? 'hidden sm:block' : ''} min-w-0 print:hidden`}>
      {archived ? <div className="rounded-[24px] border border-line bg-[#f3eaf0] p-4 sm:p-6"><TornReceipt {...paperProps} /></div> : <ReceiptPrinter
        {...paperProps}
        autoPrint={autoPrint || paperOpened}
        printLabel="Print a demo slip"
        onTear={onTear}
        className="h-[25rem] w-full border-line bg-[#f3eaf0] sm:h-[27rem]"
      />}
      {!archived && !saved && <p className="mt-3 px-1 text-sm text-muted">Swipe down to save the slip.</p>}
    </div>
    <div className="grid grid-cols-2 gap-2.5 print:hidden">
      {historyHref && <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-3">
        <span role="status" className="text-sm text-muted">{saved ? 'Saved to history' : ''}</span>
        <a href={historyHref} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-rose hover:bg-[#f5e9ef]">Receipt history</a>
      </div>}
      <details className="col-span-2 rounded-2xl border border-line bg-white px-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-1 text-sm font-semibold [&::-webkit-details-marker]:hidden">More options <span aria-hidden="true">+</span></summary>
        <div className="grid grid-cols-2 gap-2 pb-3">
          <button type="button" onClick={() => window.print()} className="min-h-12 rounded-xl bg-ink px-2 py-2 text-sm font-semibold text-white hover:bg-[#453642]">Print / save PDF</button>
          <button type="button" onClick={shareReceipt} className="min-h-12 rounded-xl border border-[#e4bdd2] bg-white px-2 py-2 text-sm font-semibold text-rose hover:bg-[#f5e9ef]">Share receipt</button>
        </div>
      </details>
      <p role="status" className={`col-span-2 text-sm text-muted ${shareStatus ? '' : 'sr-only'}`}>{shareStatus}</p>
      {showCopy && <label className="col-span-2 grid gap-1 text-sm text-muted">Receipt text
        <textarea ref={copyRef} readOnly rows={6} value={receiptText} className="w-full rounded-xl border border-line bg-white p-3 text-ink" />
      </label>}
    </div>
  </section>
}
