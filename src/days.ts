import { useEffect, useState } from 'react'

/** When a day began where the user is, or one of the days before it. */
export function dayStart(time: number, daysBefore = 0) {
  const day = new Date(time)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - daysBefore).getTime()
}

const format = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/** What to call a day, seen from today. Both are the start of a day. */
export const dayName = (day: number, today: number) =>
  day === dayStart(today, 1) ? 'Yesterday' : format.format(day)

/** The start of today, also when the app stays open past midnight. */
export function useToday() {
  const [today, setToday] = useState(() => dayStart(Date.now()))
  useEffect(() => {
    // Rather than one long timer, which would stop while the computer sleeps.
    const timer = setInterval(() => setToday(dayStart(Date.now())), 30_000)
    return () => clearInterval(timer)
  }, [])
  return today
}
