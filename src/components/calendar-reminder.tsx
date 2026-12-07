'use client'

import { buttonClass } from './zuri-controls'

export function CalendarReminder({ id, start, minutes, summary }: { id: string; start: string; minutes: number; summary: string }) {
  function save() {
    const stamp = (value: number) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
    const title = summary.replaceAll('\\', '\\\\').replace(/[\r\n]+/g, ' ').replace(/[;,]/g, '\\$&')
    const date = Date.parse(start)
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zuri//Visits//EN', 'BEGIN:VEVENT', `UID:${id}@zuri`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(date)}`, `DTEND:${stamp(date + minutes * 60000)}`, `SUMMARY:${title}`, 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Zuri visit in one hour', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'zuri-visit.ics'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <button type="button" className={buttonClass} onClick={save}>Add calendar reminder</button>
}
