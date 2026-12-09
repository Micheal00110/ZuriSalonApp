'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { SplitNav } from './SplitNav'
import { SalonMap } from './SalonMap'
import { BookingReceipt } from './BookingReceipt'
import SlotPicker, { type SlotDay } from '@/components/kokonutui/slot-picker'
import type { ReceiptSnapshot } from './BookingReceipt'
import { outlineButton, primaryButton, softButton } from '@/lib/zuri-ui'

const customerNav = [
  { href: '#discover', name: 'Discover', icon: 'ab637.svg' },
  { href: '#map', name: 'Map', icon: '13778.svg' },
  { href: '#saved', name: 'Saved', icon: 'cdb90.svg' },
  { href: '#bookings', name: 'Bookings', icon: '7bc41.svg' },
  { href: '#you', name: 'You', icon: '2200e.svg' },
]
const ownerNav = [
  { href: '#overview', name: 'Overview', icon: 'a8163.svg' },
  { href: '#agenda', name: 'Bookings', icon: '7bc41.svg' },
  { href: '#client', name: 'Clients', icon: '899b3.svg' },
  { href: '#services', name: 'Salon', icon: '2200e.svg' },
]
const ownerPages = ['create', 'overview', 'agenda', 'salon-booking', 'salon-receipt', 'payment-history', 'client', 'services', 'edit-service']
const routes = ['discover', 'map', 'saved', 'bookings', 'you', 'studio', 'appointment', 'confirmed', 'receipt', 'receipt-history', ...ownerPages]
const getPage = () => {
  const [path] = location.hash.slice(1).split('?')
  return routes.includes(path) ? path : 'discover'
}
const getReceiptReference = () => new URLSearchParams(location.hash.split('?')[1]).get('ref')
const portrait = '53311.png'
const nailPhoto = 'afe1a.png'
const studioAreas: Record<string, { lat: number; lon: number }> = {
  'Westlands, Nairobi': { lat: -1.2658, lon: 36.8032 },
  'Kilimani, Nairobi': { lat: -1.2886, lon: 36.7904 },
  'Karen, Nairobi': { lat: -1.3205, lon: 36.7075 },
}
const money = (amount: number) => `KSh ${amount.toLocaleString('en-KE')}`
const dateFmt = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', ...options }).format(date)
const todayInNairobi = () => new Date(`${new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Nairobi', dateStyle: 'short' }).format(new Date())}T09:00:00Z`)
const shiftDate = (day: Date, offset: number) => new Date(day.getTime() + offset * 86400000)
const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime()

type Service = { id: string; name: string; category: string; price: number; minutes: number; duration: string; photo: string; description: string; deposit: number }
type Booking = { service: Service; studioId: string; salon: string; area: string; date: Date; time: string; id: string; clientName: string; source: 'customer' | 'salon' }
type SavedReceipt = ReceiptSnapshot & { scope: 'salon' | 'customer'; savedAt: number }
const receiptStorageKey = 'zuri.receipt-history.v1'
const readReceiptHistory = (): SavedReceipt[] => {
  try {
    const data: unknown = JSON.parse(sessionStorage.getItem(receiptStorageKey) ?? '[]')
    return Array.isArray(data) ? data as SavedReceipt[] : []
  } catch { return [] }
}
const initialServices: Service[] = [
  { id: 'braids', name: 'Knotless braids', category: 'Hair', price: 3500, minutes: 180, duration: '3 hours', photo: portrait, description: 'Medium', deposit: 20 },
  { id: 'press', name: 'Wash & silk press', category: 'Hair', price: 2000, minutes: 75, duration: '75 minutes', photo: 'df2b2.png', description: '', deposit: 20 },
  { id: 'natural', name: 'Natural hair care', category: 'Hair', price: 1500, minutes: 60, duration: '60 minutes', photo: '337dd.png', description: '', deposit: 20 },
  { id: 'gel', name: 'Gel manicure', category: 'Nails', price: 1000, minutes: 60, duration: '60 minutes', photo: 'c1476.png', description: '', deposit: 20 },
]
const newService: Service = { id: '', name: 'Boho braids', category: 'Hair', price: 4500, minutes: 240, duration: '4 hours', photo: '75a7c.png', description: 'Lightweight braids. Soft, curly ends.', deposit: 20 }
const sampleVisits = [
  { time: '09:00', name: 'Faith Achieng', serviceId: 'press', service: 'Wash & silk press', status: 'Arriving soon' },
  { time: '11:00', name: 'Sharon Wambui', serviceId: 'gel', service: 'Gel manicure', status: 'Confirmed' },
  { time: '14:00', name: 'Nia Otieno', serviceId: 'braids', service: 'Knotless braids', status: 'Deposit paid' },
]
const timeOptions = ['09:00', '11:00', '14:00', '16:00']
const minuteOfDay = (slot: string) => Number(slot.slice(0, 2)) * 60 + Number(slot.slice(3))
const slotTime = (start: number) => `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`
const bookingHours: SlotDay['open'] = [9 * 60, 19 * 60]
const newReference = () => `ZR${crypto.randomUUID().slice(0, 6).toUpperCase()}`
const card = 'rounded-[22px] bg-white'
const field = 'min-h-12 w-full min-w-0 rounded-[15px] bg-white px-3.5 text-sm text-ink'
const textAction = softButton
const headerButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#ebdce5] bg-white px-3.5 py-1.5 text-center text-sm font-semibold text-ink transition-colors hover:border-[#dcbacd] hover:bg-[#f8eff4] focus-visible:outline-rose'
const muted = 'text-sm text-muted'
const pill = 'flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors'
const deposit = (service: Service) => Math.round(service.price * service.deposit / 100)

function Icon({ file }: { file: string }) {
  return <img className="block shrink-0" src={`/assets/${file}`} alt="" />
}

function Photo({ file, className, alt = '' }: { file: string; className: string; alt?: string }) {
  const [failed, setFailed] = useState(false)
  return <div className={`${className.includes('absolute') ? '' : 'relative'} isolate shrink-0 overflow-hidden bg-[#f1dfe9] ${className}`}>
    {failed
      ? <span className="absolute inset-0 grid place-items-center p-1 text-center text-xs text-muted">Image unavailable</span>
      : <img src={file.startsWith('blob:') ? file : `/assets/${file}`} alt={alt} className="absolute inset-0 size-full object-cover" onError={() => setFailed(true)} />}
  </div>
}

function Action({ children, onClick, type = 'button', form, pale = false, arrow = '43495.svg' }: { children: ReactNode; onClick?: () => void; type?: 'button' | 'submit'; form?: string; pale?: boolean; arrow?: string }) {
  return <button type={type} form={form} onClick={onClick} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose ${pale ? 'bg-[#f6eaf2] text-rose hover:bg-[#efdae8]' : 'bg-rose text-white hover:bg-[#8f2d59]'}`}>
    {children}<Icon file={arrow} />
  </button>
}

function Header({ title, back, right, close = false }: { title: string; back: string; right?: ReactNode; close?: boolean }) {
  return <header className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2">
    {!close && <a href={back} aria-label="Go back" className={`${headerButton} size-11 shrink-0 px-0`}><Icon file="0bfbe.svg" /></a>}
    <p className="min-w-[84px] flex-1 text-sm font-semibold leading-relaxed text-ink">{title}</p>
    {right}
    {close && <a href={back} aria-label="Close" className={`${headerButton} size-11 shrink-0 px-0`}><Icon file="6425b.svg" /></a>}
  </header>
}

function Label({ title, children }: { title: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm text-muted">{title}{children}</label>
}

function Tabs({ items, value, onChange }: { items: string[]; value: string; onChange: (item: string) => void }) {
  return <div className="flex flex-wrap gap-2">{items.map((item) =>
    <button key={item} aria-pressed={item === value} className={`${pill} ${item === value ? 'bg-rose text-white' : 'bg-white text-muted hover:bg-[#f0e4ec]'}`} onClick={() => onChange(item)}>{item}</button>)}</div>
}

const title30 = 'text-[30px] font-semibold leading-[1.12] tracking-[-.035em]'
const subhead = 'text-[18px] font-semibold leading-tight'
const routeTo = (page: string) => { location.hash = page }

function WhatsApp({ phone, message, children, className, label, descriptionId }: { phone: string; message: string; children: ReactNode; className: string; label?: string; descriptionId?: string }) {
  return <a aria-label={label} aria-describedby={descriptionId} className={className} href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">{children}</a>
}

function WhatsIcon() {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5L4 20.6l1.1-4A8.5 8.5 0 1 1 20.5 12Z"/><path d="M9 8.2c-.9.2-1.3 1.3-.9 2.2 1 2.6 3 4.4 5.5 5 .9.2 1.8-.4 2-1.2l.1-.6-2.1-1-1 .9a6 6 0 0 1-2.5-2.5l.7-.9L9.9 8c-.3 0-.6.1-.9.2Z"/></svg>
}

function StyleRequest({ salon, phone, nailStudio }: { salon: string; phone: string; nailStudio: boolean }) {
  const [style, setStyle] = useState('')
  const [details, setDetails] = useState('')
  const panelId = useId()
  const styleName = style.trim()
  const message = [
    `Hi ${salon}! I'd like to request a style that isn't on your service list.`,
    `Style: ${styleName}`,
    details.trim() && `Details: ${details.trim()}`,
    'Can you do this look? Please let me know the price and your availability.',
  ].filter(Boolean).join('\n\n')
  const buttonClass = 'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold sm:w-fit'

  return <details className="group mt-5 rounded-[20px] border border-line bg-white">
    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-[20px] px-4 py-3 text-sm font-semibold text-rose hover:bg-[#f8eff4] [&::-webkit-details-marker]:hidden">
      Request a style
      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-[#f4dfe9] text-base leading-none group-open:rotate-45">+</span>
    </summary>
    <div className="grid gap-3 border-t border-line p-4">
      <Label title="What style would you like?">
        <input className={`${field} border border-line`} placeholder={nailStudio ? 'e.g. Short chrome French tips' : 'e.g. Shoulder-length boho braids'} maxLength={100} value={style} onChange={(event) => setStyle(event.target.value)} />
      </Label>
      <Label title="Details (optional)">
        <textarea className={`${field} min-h-24 resize-y border border-line py-3`} placeholder="Colour, length, or a reference link" maxLength={500} value={details} onChange={(event) => setDetails(event.target.value)} />
      </Label>
      <div className="grid gap-2">
        {styleName ? <WhatsApp phone={phone} message={message} descriptionId={panelId} className={`${buttonClass} bg-[#eaf5ed] text-[#245b40] hover:bg-[#daf0e1]`}>
          <WhatsIcon /> Open WhatsApp draft
        </WhatsApp> : <button type="button" disabled className={`${buttonClass} bg-[#f0e8ed] text-muted`}><WhatsIcon /> Open WhatsApp draft</button>}
        <p id={panelId} className={muted}>{phone ? 'Send the draft in WhatsApp to ask for a quote. This isn’t a booking.' : 'No salon number is listed. Choose the salon’s contact in WhatsApp to send the draft.'}</p>
      </div>
    </div>
  </details>
}

export default function App({ catalog }: { catalog?: ReactNode }) {
  const [page, setPage] = useState('discover')
  const [receiptReference, setReceiptReference] = useState<string | null>(null)
  const [receiptHistory, setReceiptHistory] = useState<SavedReceipt[]>([])
  const [loadedHistory, setLoadedHistory] = useState(false)
  useEffect(() => {
    setReceiptHistory(readReceiptHistory())
    setLoadedHistory(true)
  }, [])
  useEffect(() => {
    if (!loadedHistory) return
    try { sessionStorage.setItem(receiptStorageKey, JSON.stringify(receiptHistory)) } catch { /* The current preview still keeps receipts in memory. */ }
  }, [receiptHistory, loadedHistory])
  const mainRef = useRef<HTMLElement>(null)
  const [services, setServices] = useState(initialServices)
  const [studio, setStudio] = useState('amara')
  const [salon, setSalon] = useState('Amara Studio')
  const [area, setArea] = useState('Westlands, Nairobi')
  const [phone, setPhone] = useState('')
  const [neighborhood, setNeighborhood] = useState('Westlands')
  const [favorites, setFavorites] = useState<string[]>([])
  const [category, setCategory] = useState('For you')
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  const [studioTab, setStudioTab] = useState('Services')
  const [mapSalon, setMapSalon] = useState('amara')
  const [studioSource, setStudioSource] = useState('discover')
  const [selectedId, setSelectedId] = useState('braids')
  const [today] = useState(todayInNairobi)
  const [dateOffset, setDateOffset] = useState(0)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null)
  const [agendaRange, setAgendaRange] = useState('Today')
  const [salonDraft, setSalonDraft] = useState(() => ({ clientName: '', serviceId: 'braids', day: shiftDate(today, 1).toISOString().slice(0, 10), time: '14:00' }))
  const [serviceFilter, setServiceFilter] = useState('All')
  const [draft, setDraft] = useState(newService)
  const [showDeposit, setShowDeposit] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [notification, setNotification] = useState(false)
  const [client, setClient] = useState('Faith Achieng')
  const [notes, setNotes] = useState<Record<string, string[]>>({ 'Faith Achieng': ['A quiet chair & ginger tea', 'Natural hair · Gentle heat'] })
  const [history, setHistory] = useState(false)
  const [dialog, setDialog] = useState<'note' | 'client' | 'cancel' | null>(null)
  const [dialogText, setDialogText] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [cancelId, setCancelId] = useState('')
  const uploadedPhotos = useRef<string[]>([])
  const [flash, setFlash] = useState('')

  useEffect(() => {
    const change = () => {
      setPage(getPage())
      setReceiptReference(getReceiptReference())
      setFlash('')
      window.scrollTo(0, 0)
      requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }))
    }
    setPage(getPage())
    setReceiptReference(getReceiptReference())
    window.addEventListener('hashchange', change)
    return () => {
      window.removeEventListener('hashchange', change)
      uploadedPhotos.current.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])
  useEffect(() => {
    if (dialog && !dialogRef.current?.open) dialogRef.current?.showModal()
    if (!dialog && dialogRef.current?.open) dialogRef.current.close()
  }, [dialog])

  const isOwner = ownerPages.includes(page)
  const isHistory = page === 'payment-history' || page === 'receipt-history'
  const receiptScope = isOwner ? 'salon' : 'customer'
  const historyHref = isOwner ? '#payment-history' : '#receipt-history'
  const savedReceipts = receiptHistory.filter((entry) => entry.scope === receiptScope)
  const archivedReceipt = isHistory ? savedReceipts.find((entry) => entry.reference === receiptReference) : undefined
  const navActive = page === 'studio' || page === 'appointment' ? `#${studioSource}` : page === 'confirmed' || page === 'receipt' || page === 'receipt-history' ? '#bookings' : page === 'create' || page === 'edit-service' ? '#services' : page === 'salon-booking' || page === 'salon-receipt' || page === 'payment-history' ? '#agenda' : `#${page}`
  const mapSalons = [
    { id: 'amara', name: salon, area, ...studioAreas[area], photo: portrait, category: 'Hair salon' },
    { id: 'nails', name: 'The Nail Room', area: 'Kilimani, Nairobi', lat: -1.2956, lon: 36.7843, photo: nailPhoto, category: 'Nail salon' },
  ]
  const amara = studio === 'amara'
  const salonName = amara ? salon : 'The Nail Room'
  const salonArea = amara ? area : 'Kilimani, Nairobi'
  const salonPhoto = amara ? portrait : nailPhoto
  const studioServices = amara ? services.filter((s) => s.category !== 'Nails') : services.filter((s) => s.category === 'Nails')
  const selected = studioServices.find((s) => s.id === selectedId) ?? studioServices[0] ?? services[0]
  const selectedDeposit = deposit(selected)
  const isSlotTaken = (studioId: string, day: Date, slot: string, duration: number) => {
    const start = minuteOfDay(slot)
    return bookings.some((booking) => {
      if (booking.studioId !== studioId || !sameDay(booking.date, day)) return false
      const existingStart = minuteOfDay(booking.time)
      return start < existingStart + booking.service.minutes && existingStart < start + duration
    })
  }
  const currentlySaved = favorites.includes(studio)
  const salonBookings = bookings.filter((booking) => booking.studioId === 'amara')
  const customerBookings = bookings.filter((booking) => booking.source === 'customer')
  const todayBookings = salonBookings.filter((booking) => sameDay(booking.date, today))
  const demoBookings: Booking[] = sampleVisits.map((visit, i) => ({
    id: `ZR-DEMO-${i + 1}`, studioId: 'amara', salon, area, date: today, time: visit.time, clientName: visit.name,
    service: initialServices.find((service) => service.id === visit.serviceId) ?? initialServices[0], source: 'salon',
  }))
  const salonReceipt = [...salonBookings, ...demoBookings].find((booking) => booking.id === receiptReference) ?? salonBookings.at(-1) ?? demoBookings[0]
  const currentReceipt = page === 'salon-receipt' ? salonReceipt : page === 'receipt' && activeBooking?.source === 'customer' ? activeBooking : null
  const chronological = (a: Booking, b: Booking) => a.date.getTime() - b.date.getTime() || a.time.localeCompare(b.time)
  const visits = [...demoBookings, ...todayBookings].sort(chronological)
  const visibleVisits = page !== 'overview' && agendaRange === 'Upcoming'
    ? salonBookings.filter((booking) => booking.date > today).sort(chronological)
    : visits
  const expected = visits.reduce((sum, visit) => sum + visit.service.price, 0)
  const todayKey = today.toISOString().slice(0, 10)
  const draftDate = new Date(`${salonDraft.day}T09:00:00Z`)
  const draftService = services.find((service) => service.id === salonDraft.serviceId) ?? services[0]
  const salonSlots = timeOptions.filter((slot) => !isSlotTaken('amara', draftDate, slot, draftService.minutes))
  const draftTime = salonSlots.includes(salonDraft.time) ? salonDraft.time : salonSlots[0]
  const mobileNumber = /^\d{8,15}$/.test(phone.replace(/\D/g, '')) ? phone.replace(/\D/g, '') : ''
  const chatNumber = studio === 'nails' && ['studio', 'appointment'].includes(page) ? '' : mobileNumber
  const chatMessage = page === 'appointment' ? `Hi ${salonName}! I'd like to ask about availability for ${selected.name}.`
    : `Hi! I'd like to know more about ${page === 'confirmed' ? activeBooking?.salon ?? salonName : page === 'studio' ? salonName : 'Zuri and salon appointments'}.`

  const openStudio = (id: string) => {
    setStudioSource(page === 'map' || page === 'saved' ? page : 'discover')
    setStudio(id)
    setStudioTab('Services')
    setDateOffset(0)
    setSelectedId(id === 'amara' ? 'braids' : 'gel')
    routeTo('studio')
  }
  const openEditor = (service = newService) => {
    setDraft(service)
    setShowDeposit(false)
    routeTo('edit-service')
  }
  const confirmBooking = ({ date: day, start, minutes }: { date: string; start: number; minutes: number }) => {
    const date = new Date(`${day}T09:00:00Z`)
    const time = slotTime(start)
    if (!studioServices.length || minutes !== selected.minutes || date <= today || start < bookingHours[0] || start + minutes > bookingHours[1] || isSlotTaken(studio, date, time, minutes)) return
    const booking: Booking = { id: newReference(), studioId: studio, service: selected, salon: salonName, area: salonArea, date, time, clientName: 'Nia Otieno', source: 'customer' }
    setBookings((current) => [...current, booking])
    setActiveBooking(booking)
    routeTo('confirmed')
  }
  const saveSalonBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const clientName = salonDraft.clientName.trim()
    if (!clientName || !draftTime || !Number.isFinite(draftDate.getTime()) || draftDate < today) return
    const booking: Booking = { id: newReference(), studioId: 'amara', salon, area, date: draftDate, time: draftTime, clientName, service: draftService, source: 'salon' }
    setBookings((current) => [...current, booking])
    setAgendaRange(sameDay(draftDate, today) ? 'Today' : 'Upcoming')
    setSalonDraft({ ...salonDraft, clientName: '' })
    routeTo(`salon-receipt?ref=${booking.id}`)
  }
  const addToCalendar = (booking: Booking) => {
    const stamp = (value: Date) => value.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
    const start = new Date(`${booking.date.toISOString().slice(0, 10)}T${booking.time}:00+03:00`)
    const end = new Date(start.getTime() + booking.service.minutes * 60000)
    const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
    const event = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zuri//Booking Preview//EN', 'BEGIN:VEVENT', `UID:${booking.id}@zuri`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escape(booking.service.name)}`, `LOCATION:${escape(`${booking.salon}, ${booking.area}`)}`, 'STATUS:TENTATIVE', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    const url = URL.createObjectURL(new Blob([event], { type: 'text/calendar' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `zuri-${booking.id}.ics`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const openClient = (name: string) => {
    setClient(name)
    setHistory(false)
    routeTo('client')
  }
  const saveSalon = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSalon(String(data.get('salon')).trim() || 'Amara Studio')
    setArea(String(data.get('area')))
    setPhone(String(data.get('phone')))
    routeTo('overview')
  }

  let content: ReactNode
  let action: ReactNode
  if (page === 'discover') {
    const search = query.trim().toLowerCase()
    const hasHair = (category === 'For you' || services.some((s) => s.category === category && category !== 'Nails')) && (!search || `${salon} ${area} Hair ${services.filter((s) => s.category !== 'Nails').map((s) => s.name).join(' ')}`.toLowerCase().includes(search))
    const hasNails = (category === 'For you' || category === 'Nails') && (!search || `The Nail Room Kilimani Nails ${services.filter((s) => s.category === 'Nails').map((s) => s.name).join(' ')}`.toLowerCase().includes(search))
    const amaraDistance = neighborhood === 'Kilimani' ? '5.4 km' : '1.2 km'
    const nailsDistance = neighborhood === 'Kilimani' ? '0.8 km' : '2.4 km'
    const listing = (id: string) => <button key={id} className="flex w-full items-center gap-[13px] rounded-[18px] text-left hover:bg-white" onClick={() => openStudio(id)}>
      <Photo file={id === 'amara' ? portrait : nailPhoto} className="size-[72px] rounded-[18px]" />
      <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{id === 'amara' ? salon : 'The Nail Room'}</span><span className="mt-0.5 block text-[12px] text-muted">{id === 'amara' ? `${area.split(',')[0]} · ${amaraDistance}` : `Kilimani · ${nailsDistance}`}</span><span className="mt-0.5 block text-[12px] font-medium">★ {id === 'amara' ? '4.9 · From KSh 1,500' : '4.8 · From KSh 1,000'}</span></span>
      <Icon file="21744.svg" />
    </button>
    content = <>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line pb-3">
        <span className="text-[32px] leading-none font-semibold tracking-[-.07em] text-rose">zuri</span>
        <nav aria-label="Account" className="flex max-w-full flex-wrap gap-2">
          <a href="/sign-in" className={outlineButton}>Sign in</a>
          <a href="/create-account" className={primaryButton}>Create account</a>
        </nav>
      </header>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <label className="grid text-xs font-semibold tracking-[.12em] text-muted">NAIROBI, KENYA
          <span className="flex items-center gap-1"><Icon file="13778.svg" /><select aria-label="Choose a neighborhood" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className="min-h-11 rounded-md bg-transparent text-sm font-semibold tracking-normal text-ink">{['Westlands', 'Kilimani', 'All Nairobi'].map((value) => <option key={value}>{value}</option>)}</select></span>
        </label>
        <nav aria-label="Quick links" className="flex flex-wrap gap-2">
          <a href="#map" className={outlineButton}>Map</a>
          <a href="#saved" className={outlineButton}>Saved salons</a>
          <a href="/my-visits" className={softButton}>My Zuri visits</a>
        </nav>
      </div>
      <section aria-label="Discover Nairobi salons" className="relative isolate mt-7 min-h-[340px] overflow-hidden rounded-[30px] bg-[#f4e4ec] px-5 py-6 sm:min-h-[465px] sm:px-8 sm:py-9 lg:min-h-[490px] lg:px-10">
        <img src="/assets/zuri-hero-portrait.png" alt="A client showing off her long knotless braids" className="pointer-events-none absolute -bottom-[4.5rem] right-[-24%] z-10 w-[145%] max-w-none sm:-bottom-8 sm:right-[18%] sm:w-full sm:max-w-[960px] lg:right-[18%]" />
        <div className="relative z-20 flex min-h-[220px] max-w-[570px] flex-col items-start justify-start sm:min-h-[385px] sm:justify-center lg:min-h-[410px]">
          <p className="text-xs font-semibold tracking-[.16em] text-rose">YOUR NAIROBI BEAUTY EDIT</p>
          <h1 className="mt-3 max-w-[9ch] text-[42px] font-semibold leading-[.99] tracking-[-.055em] text-balance sm:text-[56px] lg:text-[66px]">Find your next good look.</h1>
        </div>
        <span className="absolute right-4 bottom-4 z-20 rounded-full bg-white/90 px-3 py-2 text-xs font-semibold text-ink shadow-sm sm:right-6 sm:bottom-6">Made for Nairobi</span>
      </section>
      <div className="mt-3 flex flex-col items-start gap-3 sm:mt-4 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="max-w-[38ch] text-sm leading-relaxed text-ink sm:text-base">Discover salons that get your style, with clear prices before you book.</p><p className="mt-1 text-xs text-muted">No payment before you pick.</p></div>
        <a href="#map" className={`${primaryButton} min-h-12 px-5`}>Explore nearby salons <span aria-hidden="true">→</span></a>
      </div>
      <div className="mt-6 grid gap-4 rounded-[24px] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <label className="flex min-h-12 items-center gap-3 rounded-full border border-line bg-white px-4"><Icon file="5a959.svg" /><input value={query} onChange={(e) => setQuery(e.target.value)} type="search" aria-label="Search salons, styles or treatments" placeholder="Salon, style or treatment" className="min-h-12 min-w-0 flex-1 rounded-full text-sm placeholder:text-muted" /></label>
        <div><Tabs value={category} items={['For you', 'Hair', 'Nails', 'Spa']} onChange={setCategory} /></div>
      </div>
      {catalog}
      <p className="mt-5 text-sm text-muted"><strong>Explore the demo.</strong> Sample salons, ratings, photos, map pins and bookings are illustrative.</p>
      <section className="mt-5 rounded-[26px] bg-[#f5edf2] p-4 sm:p-5" aria-labelledby="salon-results-title">
        <div className="mb-3 flex items-center justify-between gap-2"><h2 id="salon-results-title" className="text-[19px] font-semibold">{search ? 'Search results' : 'Your next good look'}</h2>{!search && <button className={textAction} onClick={() => { setAll(!all); setCategory('For you') }}>{all ? 'Show less' : 'View all'}</button>}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          {(all || search || category === 'Hair') && hasHair && listing('amara')}
          {hasNails && listing('nails')}
          {!hasNails && !hasHair && <p className={`${card} p-4 ${muted}`}>No matches. Try a different search or category.</p>}
          {!hasNails && hasHair && !all && !search && category !== 'Hair' && <p className={muted}>Explore the featured salon to see available services.</p>}
        </div>
      </section>
    </>
  } else if (page === 'map') {
    const focusedSalon = mapSalons.find((entry) => entry.id === mapSalon) ?? mapSalons[0]
    content = <>
      <Header title="Nairobi map" back="#discover" right={<a href="#discover" className={headerButton}>List view</a>} />
      <section aria-label="Explore Nairobi salon locations" className="relative isolate mt-4 min-h-[630px] overflow-hidden rounded-[30px] bg-[#e8ede6] sm:min-h-[600px] lg:min-h-[620px]">
        <div className="absolute inset-0 z-0"><SalonMap salons={mapSalons} active={mapSalon} onSelect={setMapSalon} /></div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-b from-ink/30 via-transparent to-ink/55" />
        <div className="pointer-events-none relative z-10 flex min-h-[630px] flex-col justify-between p-4 sm:min-h-[600px] sm:p-6 lg:min-h-[620px] lg:p-8">
          <div className="pointer-events-auto flex items-start justify-between gap-3">
            <div className="max-w-[min(100%,28rem)] rounded-[24px] bg-white/95 p-4 shadow-xl backdrop-blur-md sm:p-5">
              <p className="text-xs font-semibold tracking-[.14em] text-rose">NAIROBI, KENYA · {mapSalons.length} SALONS</p>
              <h1 className="mt-2 max-w-[17ch] text-[28px] font-semibold leading-tight tracking-[-.04em] text-ink text-balance sm:text-[34px]">Find a good place for your next good look.</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">Tap a pin or salon card to explore the neighborhood.</p>
            </div>
            <span className="hidden rounded-full bg-white/95 px-4 py-2.5 text-sm font-semibold text-ink shadow-lg backdrop-blur sm:inline-flex">Drag to explore</span>
          </div>
          <div className="pointer-events-auto flex flex-col items-stretch justify-between gap-3 lg:flex-row lg:items-end">
            <article className="flex max-w-xl items-center gap-3 rounded-[24px] bg-white/95 p-3 shadow-xl backdrop-blur-md sm:gap-4 sm:p-4">
              <Photo file={focusedSalon.photo} alt="" className="size-[76px] rounded-[18px] sm:size-[90px]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold tracking-[.08em] text-rose">SALON NEAR YOU</p>
                <h2 className="mt-1 break-words text-base font-semibold leading-tight text-ink sm:text-lg">{focusedSalon.name}</h2>
                <p className="mt-1 text-sm text-muted">{focusedSalon.area.split(',')[0]} · {focusedSalon.category}</p>
                <button onClick={() => openStudio(focusedSalon.id)} className={`${primaryButton} mt-3 min-h-10 px-4 text-sm`}>View salon <span aria-hidden="true">→</span></button>
              </div>
            </article>
            <div className="flex gap-2 overflow-x-auto rounded-[24px] bg-white/90 p-2 shadow-xl backdrop-blur-md sm:max-w-xl sm:p-2.5" aria-label="Choose a salon">
              {mapSalons.map((entry) => <button key={entry.id} type="button" onClick={() => setMapSalon(entry.id)} aria-pressed={entry.id === mapSalon}
                className={`flex min-w-[190px] items-center gap-2.5 rounded-[18px] p-2 text-left transition-colors ${entry.id === mapSalon ? 'bg-[#f4e4ec]' : 'hover:bg-canvas'}`}>
                <Photo file={entry.photo} alt="" className="size-12 rounded-[14px]" />
                <span className="min-w-0"><span className="block break-words text-sm font-semibold text-ink">{entry.name}</span><span className="mt-0.5 block text-xs text-muted">{entry.area.split(',')[0]}</span></span>
              </button>)}
            </div>
          </div>
        </div>
      </section>
      <p className="mt-3 text-xs text-muted">Approximate neighborhood pins · Map data © OpenStreetMap contributors</p>
    </>
  } else if (page === 'studio') {
    content = <>
      <Header title="Salon profile" back={`#${studioSource}`} right={<button aria-label={currentlySaved ? 'Remove from saved salons' : 'Save salon'} aria-pressed={currentlySaved} className={`${headerButton} size-11 px-0 ${currentlySaved ? 'border-[#dcbacd] bg-[#f4dfe9]' : ''}`} onClick={() => setFavorites((current) => currentlySaved ? current.filter((id) => id !== studio) : [...current, studio])}><Icon file="09344.svg" /></button>} />
      <Photo file={salonPhoto} key={salonPhoto} className="mt-2 h-[264px] w-full rounded-[27px] sm:h-85" />
      <div className="-mt-12 relative ml-3.5 mb-8 w-fit rounded-full bg-white/90 px-3 py-2 text-[12px] font-semibold">★ {amara ? '4.9 (128 reviews)' : '4.8'}</div>
      <div className="flex items-center justify-between gap-3"><h1 className="text-[28px] font-semibold">{salonName}</h1><span className="text-[12px] font-medium text-[#276744]">OPEN</span></div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-sm leading-relaxed text-muted">{salonArea}</p><a href="#map" className={headerButton} onClick={() => setMapSalon(studio)}><Icon file="13778.svg" />Show on map</a></div>
      <div className="mt-2 flex gap-5">{['Services', 'Our work', 'Reviews'].map((tab) => <button key={tab} aria-pressed={studioTab === tab} className={`min-h-11 border-b-2 text-[13px] font-medium ${studioTab === tab ? 'border-rose text-ink' : 'border-transparent text-muted'}`} onClick={() => setStudioTab(tab)}>{tab}</button>)}</div>
      {studioTab === 'Services' && <section className="mt-4">
        <div className="flex items-center justify-between"><h2 className={subhead}>{amara ? 'Made for your hair' : 'Made for your nails'}</h2><span className="text-[12px] text-muted">{studioServices.length} services</span></div>
        <div className="mt-2 grid gap-1">{studioServices.map((service) => <button key={service.id} aria-pressed={service.id === selected.id} onClick={() => setSelectedId(service.id)} className="flex min-h-[50px] w-full items-center gap-2 rounded-2xl py-1 text-left hover:bg-white">
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{service.name}</span><span className="block text-[12px] text-muted">{service.description && `${service.description} · `}{service.duration}</span></span>
          <span className="shrink-0 text-[12px] font-semibold">{money(service.price)}</span><span className={`grid size-[30px] place-items-center rounded-full ${service.id === selected.id ? 'bg-[#f4dfe9]' : 'bg-white'}`}><Icon file={service.id === selected.id ? 'a61ed.svg' : '2f19d.svg'} /></span>
        </button>)}</div>
      </section>}
      {studioTab === 'Our work' && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{studioServices.map((service) => <figure key={service.id}><Photo file={service.photo} className="aspect-square rounded-[18px]" alt={service.name} /><figcaption className="mt-2 text-sm font-medium">{service.name}</figcaption></figure>)}</div>}
      {studioTab === 'Reviews' && <div className={`${card} mt-4 p-5`}><h2 className={subhead}>★ {amara ? '4.9 · 128 reviews' : '4.8'}</h2><p className={`mt-2 ${muted}`}>This preview shows the overall salon rating.</p></div>}
      <StyleRequest key={studio} salon={salonName} phone={chatNumber} nailStudio={!amara} />
    </>
    action = studioServices.length > 0 && <Action onClick={() => routeTo('appointment')}>Book {selected.name.toLowerCase()}</Action>
  } else if (page === 'appointment') {
    const firstDay = shiftDate(today, dateOffset + 1)
    const days: SlotDay[] = Array.from({ length: 5 }, (_, i) => {
      const day = shiftDate(firstDay, i)
      return {
        date: day.toISOString().slice(0, 10),
        open: bookingHours,
        busy: bookings.filter((booking) => booking.studioId === studio && sameDay(booking.date, day)).map((booking) => {
          const start = minuteOfDay(booking.time)
          return [start, start + booking.service.minutes]
        }),
      }
    })
    content = <>
      <Header title="Your appointment" back="#studio" />
      <h1 className={`mt-5 ${title30}`}>Choose a time</h1>
      <div className="mt-5 grid items-start gap-4 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] sm:gap-6">
        <aside className={`${card} grid gap-2 border border-line px-4 py-4 sm:order-2 sm:px-5`} aria-label="Booking estimate">
          <h2 className={subhead}>Booking estimate</h2>
          <dl className="grid gap-2 text-sm leading-relaxed">
            <div className="flex justify-between gap-3"><dt>Service total</dt><dd className="shrink-0 font-semibold tabular-nums">{money(selected.price)}</dd></div>
            <div className="flex justify-between gap-3 text-muted"><dt>Est. deposit</dt><dd className="shrink-0 tabular-nums">{money(selectedDeposit)}</dd></div>
            <div className="flex justify-between gap-3 text-muted"><dt>Est. balance</dt><dd className="shrink-0 tabular-nums">{money(selected.price - selectedDeposit)}</dd></div>
          </dl>
          <p className="mt-1 border-t border-line pt-2 text-sm text-muted">Preview · no payment or reservation.</p>
        </aside>
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className={subhead}>{dateFmt(firstDay, { month: 'long', year: 'numeric' })}</h2>
            <div className="flex gap-2">
              <button type="button" className={`${headerButton} size-11 px-0 disabled:opacity-50`} aria-label="Previous dates" disabled={dateOffset === 0} onClick={() => setDateOffset((n) => Math.max(0, n - 5))}><Icon file="4e087.svg" /></button>
              <button type="button" className={`${headerButton} size-11 px-0`} aria-label="Next dates" onClick={() => setDateOffset((n) => n + 5)}><Icon file="e7119.svg" /></button>
            </div>
          </div>
          {studioServices.length > 0 ? <SlotPicker key={`${studio}-${selected.id}-${dateOffset}`} host={{ name: salonName, title: selected.name, avatarUrl: `/assets/${salonPhoto}` }} days={days} durations={[selected.minutes]} timezone="East Africa Time (EAT)" confirmLabel="Save preview booking" onBook={confirmBooking} className="max-w-none border-line px-4 py-5 sm:px-5" /> : <p className={muted}>No bookable services.</p>}
        </section>
      </div>
    </>
  } else if (page === 'confirmed' && activeBooking?.source === 'customer') {
    const booking = activeBooking
    content = <>
      <Header title="YOUR APPOINTMENT" back="#discover" close />
      <div className="mt-4 flex items-center gap-4"><div className="grid size-14 shrink-0 place-items-center rounded-full bg-[#f4e3ec]"><Icon file="558a4.svg" /></div><div><h1 className="text-[29px] font-semibold leading-tight tracking-[-.03em]">Preview booking saved</h1><p className="mt-1 text-sm text-muted">No payment was taken.</p></div></div>
      <div className={`${card} mt-5 p-[18px]`}>
        <div className="flex items-center gap-3"><Photo file={booking.service.photo} className="h-[78px] w-[69px] rounded-[17px]" /><div><h2 className="text-[17px] font-semibold">{booking.service.name}</h2><p className="mt-1 text-[13px] text-muted">{booking.salon}</p><p className="mt-1 text-[12px] text-muted">Booking #{booking.id}</p></div></div>
        <div className="mt-4 grid gap-4 border-t border-line pt-4">
          <div className="flex items-center gap-3"><Icon file="d2381.svg" /><div><p className="text-[13px] font-semibold">{dateFmt(booking.date, { weekday: 'short', day: 'numeric', month: 'long' })} · {booking.time}</p><p className="mt-1 text-[12px] text-muted">{booking.service.duration} · East Africa Time</p></div></div>
          <div className="flex items-center gap-3"><Icon file="ad65f.svg" /><div><p className="text-[13px] font-semibold">{booking.area}</p><p className="mt-1 text-[12px] text-muted">{booking.salon} · {booking.salon === 'The Nail Room' ? '2.4' : '1.2'} km away</p></div></div>
        </div>
      </div>
    </>
    action = <><Action onClick={() => routeTo('receipt')}>View booking receipt</Action><div className="mt-2 flex flex-wrap items-center justify-center gap-x-6"><a className={textAction} href="#bookings">Back to bookings</a><button className={textAction} onClick={() => addToCalendar(booking)}><Icon file="2a11b.svg" />Add to calendar</button></div></>
  } else if (isHistory) {
    const title = isOwner ? 'Payment history' : 'Receipt history'
    content = archivedReceipt ? <>
      <div className="print:hidden"><Header title={title} back={historyHref} /></div>
      <BookingReceipt key={`archived-${archivedReceipt.reference}`} {...archivedReceipt} archived />
    </> : <>
      <Header title={isOwner ? 'SALON WORKSPACE' : 'YOUR APPOINTMENTS'} back={isOwner ? '#agenda' : '#bookings'} />
      <h1 className={`mt-3 ${title30}`}>{title}</h1>
      <p className={`mt-2 ${muted}`}>Saved booking slips from this tab. These are not payment records.</p>
      {receiptReference && <p role="status" className={`mt-3 ${muted}`}>That receipt isn’t available in this tab.</p>}
      <div className="mt-5 grid gap-3">
        {savedReceipts.length ? savedReceipts.map((entry) => (
          <a key={entry.reference} href={`${historyHref}?ref=${encodeURIComponent(entry.reference)}`} className={`${card} flex min-h-18 items-center gap-3 border border-line p-4 hover:bg-[#f4eaf1]`}>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm font-semibold">{entry.service}</span>
              <span className="mt-1 block break-words text-sm text-muted">{entry.sample ? 'Sample · ' : ''}{entry.clientName || entry.salon} · {entry.reference}</span>
              <span className="mt-1 block text-sm text-muted">{entry.appointment}</span>
            </span>
            <span className="shrink-0 text-right text-sm font-semibold tabular-nums">{money(entry.total)}<span className="mt-1 block text-xs font-normal text-muted">Saved {dateFmt(new Date(entry.savedAt), { day: 'numeric', month: 'short' })}</span></span>
            <Icon file="00766.svg" />
          </a>
        )) : <div className={`${card} border border-line p-4`}>
          <p className={muted}>No saved slips yet. Open a receipt, then swipe down on the paper or tap Tear off receipt.</p>
          <a className={textAction} href={isOwner ? '#salon-receipt' : '#bookings'}>{isOwner ? 'Open a salon receipt' : 'View bookings'}</a>
        </div>}
      </div>
    </>
  } else if (currentReceipt) {
    const booking = currentReceipt
    const isSample = booking.id.startsWith('ZR-DEMO-')
    const snapshot: ReceiptSnapshot = {
      reference: booking.id, salon: booking.salon, area: booking.area, service: booking.service.name, clientName: booking.clientName,
      appointment: `${dateFmt(booking.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${booking.time} EAT`,
      total: booking.service.price, deposit: deposit(booking.service), sample: isSample,
    }
    content = <>
      <div className="print:hidden"><Header title={isOwner ? 'Salon booking receipt' : 'Booking receipt'} back={isOwner ? '#agenda' : '#bookings'} /></div>
      {isOwner && <div className="mt-2 flex flex-wrap gap-x-4 print:hidden">
        <a className={headerButton} href="#salon-booking">New receipt</a>
        <a className={headerButton} href="#agenda">Salon bookings</a>
      </div>}
      {isOwner && receiptReference && receiptReference !== booking.id && <p role="status" className="mt-2 text-sm text-muted print:hidden">That booking isn’t in this preview session. Showing {isSample ? 'a sample receipt' : 'the latest receipt'} instead.</p>}
      <BookingReceipt
        key={booking.id}
        {...snapshot}
        autoPrint={isOwner}
        historyHref={historyHref}
        saved={savedReceipts.some((entry) => entry.reference === booking.id)}
        onTear={() => setReceiptHistory((entries) => entries.some((entry) => entry.reference === booking.id && entry.scope === receiptScope)
          ? entries
          : [{ ...snapshot, scope: receiptScope, savedAt: Date.now() }, ...entries])}
      />
    </>
  } else if (page === 'salon-booking') {
    content = <>
      <Header title="SALON WORKSPACE" back="#agenda" />
      <h1 className={`mt-3 ${title30}`}>New salon booking</h1>
      <form id="salon-booking" className={`${card} mt-5 grid gap-4 border border-line p-4 sm:p-5`} onSubmit={saveSalonBooking}>
        <Label title="Client name"><input className={`${field} border border-line`} required maxLength={70} pattern={'.*\\S.*'} value={salonDraft.clientName} onChange={(event) => {
          const clientName = event.target.value
          setSalonDraft((current) => ({ ...current, clientName }))
        }} /></Label>
        <Label title="Service"><select className={`${field} border border-line`} value={draftService.id} onChange={(event) => {
          const serviceId = event.target.value
          setSalonDraft((current) => ({ ...current, serviceId }))
        }}>{services.map((service) => <option key={service.id} value={service.id}>{service.name} · {money(service.price)}</option>)}</select></Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label title="Appointment date"><input type="date" required min={todayKey} className={`${field} border border-line`} value={salonDraft.day} onChange={(event) => {
            const day = event.target.value
            setSalonDraft((current) => ({ ...current, day }))
          }} /></Label>
          <Label title="Time (EAT)"><select required className={`${field} border border-line`} value={draftTime ?? ''} onChange={(event) => {
            const time = event.target.value
            setSalonDraft((current) => ({ ...current, time }))
          }}>{!draftTime && <option value="">No times available</option>}{salonSlots.map((slot) => <option key={slot}>{slot}</option>)}</select></Label>
        </div>
        {!draftTime && <p role="status" className={muted}>Choose another date or service to see available preview times.</p>}
        <dl className="grid gap-2 border-t border-line pt-4 text-sm tabular-nums">
          <div className="flex justify-between gap-3"><dt>Service total</dt><dd className="shrink-0 font-semibold">{money(draftService.price)}</dd></div>
          <div className="flex justify-between gap-3 text-muted"><dt>Estimated deposit</dt><dd className="shrink-0">{money(deposit(draftService))}</dd></div>
        </dl>
      </form>
    </>
    action = <><Action type="submit" form="salon-booking">Save booking &amp; build receipt</Action><p className="mt-2 text-center text-sm text-muted">Preview only. This won’t take payment or send a message.</p></>
  } else if (page === 'create') {
    content = <>
      <header className="flex min-h-11 items-center justify-between"><span className="text-[29px] font-semibold tracking-[-.06em]">zuri</span><span className="text-[10px] font-semibold tracking-[.12em] text-rose">FOR SALONS</span></header>
      <Photo file="95a99.png" alt="Salon interior" className="mt-3 h-[170px] w-full rounded-[25px] sm:h-64" />
      <h1 className={`mt-[19px] ${title30}`}>Your craft.<br />Your own space.</h1><p className="mt-2 text-[12px] text-muted">More bookings. More beautiful connections.</p>
      <form id="create-salon" className="mt-4 grid gap-3" onSubmit={saveSalon}>
        <Label title="Salon name"><input className={field} name="salon" required defaultValue={salon} /></Label>
        <Label title="Mobile number · WhatsApp"><input className={field} name="phone" type="tel" autoComplete="tel" defaultValue={phone} placeholder="+254 712 345 678" pattern="[+][0-9 ()-]{8,19}" title="Enter a full international number starting with +" /></Label>
        <Label title="Location"><span className="relative"><select name="area" defaultValue={area} className={`${field} appearance-none pr-10`}>{['Westlands, Nairobi', 'Kilimani, Nairobi', 'Karen, Nairobi'].map((place) => <option key={place}>{place}</option>)}</select><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center"><Icon file="00766.svg" /></span></span></Label>
        <div className="grid gap-1.5"><label htmlFor="preview-password" className={muted}>Password</label><div className="relative"><input id="preview-password" type={showPassword ? 'text' : 'password'} placeholder="Demo only" autoComplete="new-password" className={`${field} pr-12`} /><button type="button" className="absolute inset-y-0 right-0 grid min-w-11 place-items-center rounded-lg" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}><Icon file="47701.svg" /></button></div></div>
      </form>
    </>
    action = <><Action type="submit" form="create-salon" pale arrow="2cd41.svg">Create my salon</Action><p className="mt-2 text-center text-[12px] text-muted">Preview only · no account is created. Don’t enter a real password.</p></>
  } else if (page === 'overview' || page === 'agenda') {
    content = <>
      <header className="flex items-center justify-between"><div><p className="text-[10px] font-semibold tracking-[.12em] text-rose">ZURI FOR SALONS</p><h1 className="text-[24px] font-semibold">{page === 'overview' ? salon : 'Your appointments'}</h1></div><button aria-label="Notifications" aria-expanded={notification} onClick={() => setNotification(!notification)} className="grid size-11 place-items-center rounded-full bg-white"><Icon file="6fcad.svg" /></button></header>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href="#salon-receipt" className={headerButton}>Booking receipt <Icon file="00766.svg" /></a>
        <a href="#payment-history" className={headerButton}>Payment history <Icon file="00766.svg" /></a>
      </div>
      {notification && <p className={`${card} mt-3 p-4 ${muted}`}>{todayBookings.length ? `${todayBookings.length} new preview bookings today.` : 'You’re all caught up.'}</p>}
      {page === 'overview' && <><h2 className="mt-4 text-[23px] font-semibold">Looking good, Wanjiku.</h2><p className="text-[12px] text-muted">{dateFmt(today, { dateStyle: 'full' }).replace(/ \d{4}$/, '')}</p>
        <div className="glass-lilac mt-4 grid grid-cols-2 gap-3 rounded-[25px] p-5 sm:gap-6"><div><p className="text-[12px] text-[#65445d]">Today’s bookings</p><p className="mt-1 text-[33px] font-semibold">{String(visits.length).padStart(2, '0')}</p><p className="text-[12px] text-[#65445d]">Scheduled today</p></div><div><p className="text-[12px] text-[#65445d]">Expected earnings</p><p className="mt-1 text-[22px] font-semibold">{money(expected)}</p><p className="text-[12px] text-[#65445d]">Today</p></div></div></>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {page === 'overview' ? <h2 className={subhead}>Your appointments</h2> : <Tabs items={['Today', 'Upcoming']} value={agendaRange} onChange={setAgendaRange} />}
        <a className={`${textAction} rounded-full bg-[#f0dee8] px-3`} href="#salon-booking"><Icon file="7c992.svg" />New booking</a>
      </div>
      <div className="mt-2 grid gap-2.5">{visibleVisits.length ? visibleVisits.map((visit) => {
        const sample = visit.id.startsWith('ZR-DEMO-')
        const status = (sample && sampleVisits[Number(visit.id.slice(-1)) - 1]?.status) || 'Preview booking'
        return <article key={visit.id} className={`${card} flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-3`}>
          <span className="min-w-9 text-[13px] font-semibold">{visit.time}<span className="block text-[10px] font-normal text-muted">EAT</span></span>
          <div className="min-w-[120px] flex-1">
            {sample ? <button className="min-h-11 text-left text-sm font-semibold hover:underline" onClick={() => openClient(visit.clientName)}>{visit.clientName}</button> : <h3 className="break-words text-sm font-semibold">{visit.clientName}</h3>}
            <p className="text-sm text-muted">{visit.service.name}{!sameDay(visit.date, today) && ` · ${dateFmt(visit.date, { day: 'numeric', month: 'short' })}`}</p>
            <span className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-xs ${status === 'Arriving soon' ? 'bg-[#fbeee0] text-[#765023]' : 'bg-[#edf5ef] text-[#316344]'}`}>{status}</span>
          </div>
          <a href={`#salon-receipt?ref=${visit.id}`} aria-label={`View receipt for ${visit.clientName}`} className={`${textAction} shrink-0 px-2`}>Receipt</a>
        </article>
      }) : <p className={`${card} p-4 ${muted}`}>No upcoming preview appointments.</p>}</div>
      {page === 'overview' && <><div className="mt-2 flex items-center justify-between"><h2 className="text-[16px] font-semibold">Make her feel remembered</h2><button className={textAction} onClick={() => openClient('Faith Achieng')}>Clients</button></div><button onClick={() => openClient('Faith Achieng')} className="flex w-full items-center gap-3 rounded-[20px] bg-[#f2e5ed] p-3 text-left"><Photo file={portrait} className="h-12 w-[42px] rounded-[13px]" /><span><span className="block text-[13px] font-semibold">Faith’s 5th visit ♡</span><span className="block text-[12px] text-muted">Loves a quiet chair &amp; ginger tea.</span></span></button></>}
    </>
  } else if (page === 'services') {
    const choices = ['All', 'Hair', 'Nails', ...(services.some((s) => s.category === 'Spa') ? ['Spa'] : [])]
    const choiceWithCount = (choice: string) => `${choice} · ${choice === 'All' ? services.length : services.filter((s) => s.category === choice).length}`
    content = <>
      <Header title={salon} back="#overview" right={<a href="#create" className={headerButton}>Salon settings</a>} />
      <h1 className={`mt-3 ${title30}`}>Your service edit.</h1><p className="mt-2 text-[12px] text-muted">Beautiful work. Clearly priced.</p>
      <div className="mt-5"><Tabs items={choices.map(choiceWithCount)} value={choiceWithCount(serviceFilter)} onChange={(value) => setServiceFilter(value.split(' · ')[0])} /></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{services.filter((service) => serviceFilter === 'All' || service.category === serviceFilter).map((service) => <button key={service.id} onClick={() => openEditor(service)} aria-label={`Edit ${service.name}`} className={`${card} flex items-center gap-3 p-[13px] text-left hover:bg-[#f4eaf1]`}><Photo file={service.photo} key={service.photo} className="h-[82px] w-[66px] rounded-[16px]" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{service.name}</span><span className="mt-1 block text-[12px] text-muted">{money(service.price)} · {service.duration}</span><span className="mt-1 flex items-center gap-1 text-[12px] text-[#316344]"><Icon file="be670.svg" />Bookable</span></span><Icon file="1b4ae.svg" /></button>)}</div>
    </>
    action = <><Action onClick={() => openEditor()}>Add a service</Action><p className="mt-2 text-center text-[12px] text-muted">Your services appear on your public salon page in this preview.</p></>
  } else if (page === 'edit-service') {
    const update = (changes: Partial<Service>) => setDraft((current) => ({ ...current, ...changes }))
    content = <>
      <Header title={draft.id ? 'Edit a service' : 'Add a service'} back="#services" right={<a href="#services" className={headerButton}>Cancel</a>} />
      <h1 className={`mt-3 ${title30}`}>Show your craft.</h1><p className="mt-2 text-[12px] text-muted">Make it easy to say “book me”.</p>
      <div className="relative mt-4"><Photo file={draft.photo} key={draft.photo} className="h-[153px] w-full rounded-[23px] sm:h-56" /><label className="absolute right-4 bottom-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-white bg-white/90 px-3 text-[12px] font-semibold focus-within:outline-2 sm:right-6"><Icon file="a554c.svg" />Change photo<input className="sr-only" type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) { const url = URL.createObjectURL(file); uploadedPhotos.current.push(url); update({ photo: url }) } }} /></label></div>
      <form id="service-edit" className="mt-4 grid gap-3" onSubmit={(event) => { event.preventDefault(); if (!draft.name.trim()) return; const next = { ...draft, name: draft.name.trim(), id: draft.id || crypto.randomUUID() }; setServices((current) => draft.id ? current.map((item) => item.id === draft.id ? next : item) : [...current, next]); setServiceFilter('All'); routeTo('services') }}>
        <Label title="Service name"><input required className={field} value={draft.name} onChange={(e) => update({ name: e.target.value })} /></Label>
        <Label title="Category"><span className="relative"><select className={`${field} appearance-none pr-10`} value={draft.category} onChange={(e) => update({ category: e.target.value })}>{['Hair', 'Nails', 'Spa'].map((value) => <option key={value}>{value}</option>)}</select><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center"><Icon file="00766.svg" /></span></span></Label>
        <div className="grid grid-cols-2 gap-3"><Label title="Price · KSh"><input type="number" required min="1" className={field} value={draft.price || ''} onChange={(e) => update({ price: Number(e.target.value) })} /></Label><Label title="Duration"><span className="relative"><select className={`${field} appearance-none pr-10`} value={draft.minutes} onChange={(e) => { const minutes = Number(e.target.value); update({ minutes, duration: minutes < 120 ? `${minutes} minutes` : `${minutes / 60} hours` }) }}>{[30, 60, 75, 90, 120, 180, 240, 300].map((minutes) => <option key={minutes} value={minutes}>{minutes < 120 ? `${minutes} minutes` : `${minutes / 60} hours`}</option>)}</select><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center"><Icon file="00766.svg" /></span></span></Label></div>
        <div className="rounded-[18px] bg-[#f2e5ed]"><button type="button" aria-expanded={showDeposit} onClick={() => setShowDeposit(!showDeposit)} className="flex w-full items-start justify-between gap-3 rounded-[18px] p-4 text-left"><span><span className="block text-[13px] font-semibold">Booking deposit</span><span className="mt-1 block text-[12px] text-muted">{draft.deposit}% · {money(deposit(draft))} via M-Pesa</span></span><Icon file="91894.svg" /></button>{showDeposit && <div className="px-4 pb-4"><Label title="Deposit percentage"><input className={field} type="number" min="0" max="100" value={draft.deposit} onChange={(e) => update({ deposit: Math.min(100, Math.max(0, Number(e.target.value))) })} /></Label></div>}</div>
        <Label title="Short description"><input className={field} value={draft.description} onChange={(e) => update({ description: e.target.value })} /></Label>
      </form>
    </>
    action = <><Action type="submit" form="service-edit">{draft.id ? 'Save changes' : 'Publish service'}</Action><p className="mt-2 text-center text-[12px] text-muted">Changes are visible in this preview only.</p></>
  } else if (page === 'client') {
    const isFaith = client === 'Faith Achieng'
    const next = sampleVisits.find((entry) => entry.name === client)
    const previous = shiftDate(today, -28)
    content = <>
      <Header title="Client profile" back="#overview" right={<button className={headerButton} onClick={() => { setDialogText(client); setDialog('client') }}>Edit</button>} />
      <div className="mt-3 flex items-center gap-4"><Photo file={portrait} className="h-24 w-[82px] rounded-[24px]" /><div><h1 className="text-[23px] font-semibold">{client}</h1><p className="mt-1 text-[12px] text-muted">Client since {dateFmt(shiftDate(today, -120), { month: 'long', year: 'numeric' })}</p><span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#f1dde7] px-2 py-1 text-[10px] font-semibold text-rose"><Icon file="55ed9.svg" />A familiar face</span></div></div>
      <section className="glass-lilac mt-5 rounded-[22px] p-[17px]"><div className="flex items-center justify-between"><h2 className="text-[15px] font-semibold">A little thank-you</h2><Icon file="c52dd.svg" /></div><div className="mt-3 grid grid-cols-5 gap-2">{Array.from({ length: 5 }, (_, i) => <span key={i} className={`grid h-[34px] place-items-center rounded-xl ${i < 4 ? 'bg-white/80' : 'bg-white/40'}`}><Icon file={i < 4 ? 'f4575.svg' : 'c5039.svg'} /></span>)}</div><p className="mt-3 text-[12px] font-medium text-[#65445d]">4 visits complete · Treat her on visit 5.</p></section>
      <div className="mt-2 flex items-center justify-between"><h2 className={subhead}>It’s the little things.</h2><button className={textAction} onClick={() => { setDialogText(''); setDialog('note') }}>Add note</button></div>
      <div className={`${card} grid gap-3 p-[17px]`}>{(notes[client] ?? []).map((note, i) => <div key={i}><p className="text-[12px] text-muted">{i === 0 && isFaith ? 'Her comfort' : i === 1 && isFaith ? 'Her hair' : 'Client note'}</p><p className="mt-0.5 text-[13px] font-medium">{note}</p></div>)}{!notes[client]?.length && <p className={muted}>No notes yet.</p>}</div>
      <h2 className={`mt-5 ${subhead}`}>Her next moment</h2>
      {next ? <a href="#agenda" className={`${card} mt-2 flex items-center gap-3 p-[15px] hover:bg-[#f4eaf1]`}><span className="grid min-w-11 place-items-center rounded-[13px] bg-[#f6eaf1] p-2"><span className="text-[10px] font-semibold uppercase text-rose">{dateFmt(today, { month: 'short' })}</span><span className="text-xl font-semibold">{dateFmt(today, { day: '2-digit' })}</span></span><span className="flex-1"><span className="block text-sm font-semibold">{next.service}</span><span className="block text-[12px] text-muted">Today · {next.time}{isFaith ? ' · 75 min' : ''}</span><span className="block text-[12px] text-rose">Visit 5 · {money(initialServices.find((service) => service.id === next.serviceId)?.price ?? 0)}</span></span><Icon file="72bb0.svg" /></a> : <p className={`mt-2 ${muted}`}>No upcoming visit listed.</p>}
      <div className="mt-2 flex items-center justify-between"><span className="text-[12px] text-muted">Last visit · {dateFmt(previous, { day: 'numeric', month: 'short' })}</span><button aria-expanded={history} className={textAction} onClick={() => setHistory(!history)}>{history ? 'Hide history' : 'View history'}</button></div><p className="text-[13px] font-medium">{next?.service ?? 'No recent service'}</p>
      {history && <div className={`${card} mt-2 p-4 text-sm`}>{next ? `${next.service} · ${dateFmt(previous, { dateStyle: 'medium' })}` : 'No visits to show.'}</div>}
    </>
    action = <><WhatsApp phone="" message={`Hi ${client.split(' ')[0]}! A quick reminder from ${salon}${next ? ` about your ${next.service.toLowerCase()} appointment at ${next.time} EAT` : ''}.`} className="glass-rose block rounded-[26px] p-[3px] text-[15px] font-semibold"><span className="flex min-h-[50px] flex-wrap items-center justify-center gap-2 rounded-[23px] border border-white/85 bg-white/30 px-3 py-2"><WhatsIcon />Send a personal reminder<Icon file="43495.svg" /></span></WhatsApp><p className="mt-2 text-center text-[12px] text-muted">Opens WhatsApp so you can choose the recipient and send.</p></>
  } else if (page === 'saved') {
    content = <><Header title="Your favorites" back="#discover" /><h1 className={`mt-3 ${title30}`}>Saved salons.</h1><div className="mt-5 grid gap-3">{favorites.length ? favorites.map((id) => <button key={id} onClick={() => openStudio(id)} className={`${card} flex items-center gap-3 p-3 text-left`}><Photo file={id === 'amara' ? portrait : nailPhoto} className="size-[70px] rounded-[16px]" /><span className="flex-1 font-semibold">{id === 'amara' ? salon : 'The Nail Room'}</span><Icon file="21744.svg" /></button>) : <p className={`${card} p-4 ${muted}`}>Tap the heart on a salon to save it here.</p>}</div></>
  } else if (page === 'you') {
    content = <><Header title="Your space" back="#discover" /><h1 className={`mt-3 ${title30}`}>Hello, Nia.</h1><p className={`mt-2 ${muted}`}>Your little corner of Zuri.</p><div className="mt-5 grid gap-3">{[['#salon-receipt', 'Salon booking receipt'], ['#saved', 'Saved salons'], ['#bookings', 'My bookings'], ['#overview', 'Salon workspace'], ['#create', 'Create your salon']].map(([href, name]) => <a key={href} href={href} className={`${card} flex min-h-14 items-center justify-between px-4 text-sm font-semibold hover:bg-[#f4eaf1] ${href === '#salon-receipt' ? 'border border-[#e4bdd2] text-rose' : ''}`}>{name}<Icon file="00766.svg" /></a>)}</div></>
  } else {
    content = <><Header title="Your appointments" back="#discover" /><h1 className={`mt-3 ${title30}`}>My bookings.</h1><div className="mt-5 grid gap-3">{customerBookings.length ? customerBookings.map((booking) => <article key={booking.id} className={`${card} border border-line p-4`}><div className="flex flex-wrap items-start justify-between gap-2"><h2 className="font-semibold">{booking.service.name}</h2><span className="rounded-full bg-[#f5e9ef] px-2.5 py-1 text-xs font-semibold text-rose">Preview</span></div><p className={`mt-1 ${muted}`}>{booking.salon} · {dateFmt(booking.date, { dateStyle: 'medium' })} · {booking.time} EAT</p><div className="mt-2 flex flex-wrap gap-x-4 border-t border-line pt-1"><button className={textAction} onClick={() => { setActiveBooking(booking); routeTo('confirmed') }}>View booking</button><button className={textAction} onClick={() => { setActiveBooking(booking); routeTo('receipt') }}>Receipt</button><button className="inline-flex min-h-11 items-center text-sm text-muted hover:underline" onClick={() => { setCancelId(booking.id); setDialog('cancel') }}>Cancel</button></div></article>) : <div className={`${card} border border-line p-4`}><p className={muted}>You don’t have any appointments in this preview yet.</p><a className={textAction} href="#discover">Browse salons</a></div>}</div></>
  }

  return <div className="flex min-h-dvh w-full flex-col bg-canvas print:block print:min-h-0 print:bg-white">
    <main ref={mainRef} tabIndex={-1} className={`mx-auto flex w-full flex-1 flex-col px-[22px] pt-5 pb-5 outline-none sm:px-8 sm:pt-8 print:block print:max-w-none print:p-0 ${page === 'discover' || page === 'map' ? 'max-w-[1140px]' : 'max-w-[790px]'}`}>
      {page !== 'discover' && <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 rounded-xl border border-line px-3 text-sm text-muted print:hidden">
        <span className="py-2">Demo workspace · No real bookings or payments</span><a className={textAction} href="/my-visits">My Zuri visits →</a>
      </div>}
      <div>{content}</div>
      {page === 'bookings' && <a href="#receipt-history" className={`${textAction} mt-3`}>Receipt history <Icon file="00766.svg" /></a>}
      {flash && <p role="status" className="mt-3 text-sm text-rose">{flash}</p>}
      {action && <div className="mt-auto pt-6">{action}</div>}
    </main>
    <footer className="sticky bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur print:hidden">
      <div className="relative mx-auto flex min-h-[66px] max-w-[1140px] flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 py-2 sm:px-8">
        {isOwner && <a href="#discover" className={`${outlineButton} order-3 sm:absolute sm:left-8`}>Customer view</a>}
        <SplitNav key={isOwner ? 'owner' : 'customer'} items={isOwner ? ownerNav : customerNav} active={navActive} />
        <WhatsApp phone={chatNumber} message={chatMessage} label={chatNumber ? 'Contact on WhatsApp' : 'Share a draft on WhatsApp'} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#eaf5ed] px-3 text-sm font-semibold text-[#245b40] hover:bg-[#daf0e1] sm:absolute sm:right-8"><WhatsIcon /><span className="hidden min-[450px]:inline">WhatsApp</span></WhatsApp>
      </div>
    </footer>
    <dialog ref={dialogRef} onClose={() => setDialog(null)} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[24px] bg-canvas p-5 text-ink backdrop:bg-ink/45" aria-labelledby="dialog-title">
      <form onSubmit={(event) => {
        event.preventDefault()
        if (dialog === 'note' && dialogText.trim()) setNotes((current) => ({ ...current, [client]: [...(current[client] ?? []), dialogText.trim()] }))
        if (dialog === 'client' && dialogText.trim()) {
          setNotes((current) => ({ ...current, [dialogText.trim()]: current[client] ?? [] }))
          setClient(dialogText.trim())
        }
        if (dialog === 'cancel') {
          setBookings((current) => current.filter((booking) => booking.id !== cancelId))
          if (activeBooking?.id === cancelId) setActiveBooking(null)
        }
        setFlash(dialog === 'cancel' ? 'Preview booking cancelled.' : 'Saved for this preview.')
        setDialog(null)
      }}>
        <h2 id="dialog-title" className={`${subhead} mb-3`}>{dialog === 'note' ? 'Add a client note' : dialog === 'client' ? 'Edit client name' : 'Cancel this preview booking?'}</h2>
        {dialog !== 'cancel' && <Label title={dialog === 'note' ? 'Note' : 'Client name'}><input autoFocus required className={field} value={dialogText} onChange={(e) => setDialogText(e.target.value)} /></Label>}
        <div className="mt-4 flex justify-end gap-4"><button type="button" className={textAction} onClick={() => setDialog(null)}>{dialog === 'cancel' ? 'Keep booking' : 'Cancel'}</button><button type="submit" className={`${pill} bg-ink text-white`}>{dialog === 'cancel' ? 'Cancel booking' : 'Save'}</button></div>
      </form>
    </dialog>
  </div>
}
