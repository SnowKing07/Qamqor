export function eventStatus(event, now = new Date().toISOString()) {
  if (event.done) return event.done > event.deadline ? 'late' : 'done'
  if (now > event.deadline) return 'miss'
  return now >= event.due ? 'due' : 'wait'
}

export async function saveMark(write, read, change) {
  try {
    await write()
  } catch (error) {
    if (!(error instanceof TypeError || error instanceof SyntaxError)) throw error
    let saved
    try { saved = await read() } catch {
      throw Error('Байланыс үзілді. Белгінің сақталғанын тексеру үшін бетті жаңартыңыз.')
    }
    if (!saved || Boolean(saved.done) !== change.done ||
        (change.measurement && Object.entries(change.measurement).some(([key,value])=>saved[key]!==value)) ||
        (change.result !== undefined && saved.result !== change.result)) {
      throw Error('Қажетті белгі күнделікте жоқ. Әрекетті қайталаңыз.')
    }
  }
}

export function totals(events,now=new Date().toISOString()){
 const eligible=events.filter(e=>eventStatus(e,now)!=='wait').length
 const done=events.filter(e=>e.done).length
 return {eligible,done,later:events.length-eligible,percent:eligible?100*done/eligible:0}
}
