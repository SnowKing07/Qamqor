import { day, events, occurs, shift, occurrenceTime } from './care.ts'
import { rows } from './db.ts'

export async function agenda(owner: string, offset: number) {
  const today = day()
  const plans = await rows(
    'SELECT title,kind,note,start_day,end_day,clock,days,o.details FROM plans p LEFT JOIN plan_options o ON o.plan=p.id WHERE owner=? AND (end_day IS NULL OR end_day>=?) ORDER BY clock,title',
    owner,
    today,
  )
  const current = offset === 0 ? await events(owner, today, today) : []
  return Array.from({ length: 7 }, (_, i) => {
    const date = shift(today, offset + i)
    return {
      date,
      items:
        date === today
          ? current
          : plans
              .filter((p) => occurs(p, date))
              .map((p) => ({ ...p, clock: occurrenceTime(p, date) }))
              .sort((a, b) => a.clock.localeCompare(b.clock)),
    }
  })
}
