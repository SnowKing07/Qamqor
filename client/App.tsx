import { totals } from './event-state.js'
import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { createStore } from 'zustand/vanilla'
import { mount } from './ui.js'
import type { Preferences, CareEvent } from '../shared/contracts'
const preferences = createStore<Preferences>(() => ({ owner: '', period: 7 }))
const TextSize = createContext({ large: false, toggle: () => {} })
function Summary({ events }: { events: CareEvent[] }) {
  const { eligible, done, percent } = totals(events)
  if (!eligible)
    return (
      <>
        <h2>Күн қорытындысы</h2>
        <p>Әзірге тапсырма жоқ</p>
        <span>Кейін · {events.length}</span>
      </>
    )
  return (
    <>
      <h2>Күн қорытындысы</h2>
      <p className="big">
        {done} / {eligible}
      </p>
      <span>тапсырма орындалды · Кейін: {events.length - eligible}</span>
      <div
        className="progress"
        role="meter"
        aria-label="Орындалған тапсырмалар"
        aria-valuenow={done}
        aria-valuemax={eligible || 1}
      >
        <i style={{ width: percent + '%' }} />
      </div>
      <a href="/history" data-nav="history">
        Тарихты көру →
      </a>
    </>
  )
}
function Calendar() {
  const target = useRef<HTMLDivElement>(null),
    navigate = useNavigate(),
    size = useContext(TextSize)
  const current = useRef({ navigate, size })
  current.current = { navigate, size }
  useEffect(() => {
    let summary: ReturnType<typeof createRoot> | undefined
    const release = mount(target.current, {
      navigate: (to: string) => current.current.navigate(to),
      large: () => current.current.size.large,
      toggleLarge: () => current.current.size.toggle(),
      store: { read: preferences.getState, set: preferences.setState },
      beforeShow: () => {
        summary?.unmount()
        summary = undefined
      },
      summary: (host: Element, events: CareEvent[]) => {
        summary = createRoot(host)
        summary.render(<Summary events={events} />)
      },
    })
    return () => {
      release()
      summary?.unmount()
    }
  }, [])
  return <div ref={target} />
}
function App() {
  const [large, setLarge] = useState(localStorage.getItem('qamqor-text') === 'large')
  const toggle = () =>
    setLarge((old) => {
      localStorage.setItem('qamqor-text', old ? 'normal' : 'large')
      return !old
    })
  return (
    <TextSize.Provider value={{ large, toggle }}>
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<Calendar />} />
        </Routes>
      </BrowserRouter>
    </TextSize.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
