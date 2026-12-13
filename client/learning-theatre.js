// Three illustrated stories. No cameras, uploads or remote media.
const films = [
  [
    'Суық тигенде',
    'https://medlineplus.gov/commoncold.html',
    [
      'Суық тиюге көзге көрінбейтін кішкентай вирустар себеп болады.',
      'Мұрныңнан су ағып, түшкіруің мүмкін. Әркімнің сезімі әртүрлі.',
      'Өзіңді жайсыз сезінсең, қасыңдағы ересекке қалай сезініп тұрғаныңды айт.',
    ],
  ],
  [
    'МРТ бөлмесінде',
    'https://www.nhs.uk/tests-and-treatments/mri-scan/',
    [
      'МРТ аппараты үлкен сақинаға ұқсайды. Ол денеңнің ішкі көрінісін түсіреді.',
      'Үстел баяу жылжиды. Түсірілім кезінде қозғалыссыз жатуды сұрайды.',
      'Аппарат тақылдауы мүмкін. Маман сені ести алады. Қалай сөйлесуді алдын ала сұрап ал.',
    ],
  ],
  [
    'Тамшылатқыш',
    'https://www.esneft.nhs.uk/leaflet/our-quick-guide-to-cannulation/',
    [
      'Қолдағы жіңішке жұмсақ түтікше арқылы сұйықтық немесе дәрі беріледі.',
      'Түтікшені салғанда шаншу сезілуі мүмкін. Маман не істейтінін сұрай аласың.',
      'Қолың ауырса немесе мазасыздансаң, қасыңдағы ересекке айт.',
    ],
  ],
]
export const filmNames = films.map((f) => f[0])
const star =
  '<g class="littleGuide"><path fill="#ffca55" stroke="#d89226" stroke-width="3" d="M90 105Q98 84 107 106L120 132 154 136Q172 140 157 155L133 179 138 213Q137 230 119 220L96 207 64 222Q47 228 51 209L56 177 33 154Q19 137 42 135L74 131Z"/><g fill="#233f40"><circle cx="79" cy="158" r="5"/><circle cx="113" cy="158" r="5"/></g><path d="M84 175q12 14 24 0" fill="none" stroke="#233f40" stroke-width="4" stroke-linecap="round"/><g fill="#ef895a"><ellipse cx="67" cy="173" rx="9" ry="5"/><ellipse cx="125" cy="173" rx="9" ry="5"/></g></g>'
const scenes = [
  '<g class="floatGerm" transform="translate(355 144)"><circle r="77" fill="#e6f7f3" stroke="#71b2ae" stroke-width="9"/><path d="M52 58l53 53" stroke="#20595a" stroke-width="21" stroke-linecap="round"/><g class="germ">' +
    Array.from(
      { length: 10 },
      (_, i) =>
        '<g transform="rotate(' +
        i * 36 +
        ')"><path d="M0 -28v-21" stroke="#448c7c" stroke-width="7"/><circle cy="-49" r="7" fill="#448c7c"/></g>',
    ).join('') +
    '<circle r="36" fill="#72b69a"/><g fill="#397961"><circle cx="-12" cy="-12" r="7"/><circle cx="12" cy="4" r="9"/><circle cx="-9" cy="16" r="5"/></g></g></g>',
  '<rect x="334" y="35" width="178" height="212" rx="72" fill="#8ab9c0"/><rect x="286" y="35" width="189" height="212" rx="80" fill="#fff"/><circle cx="380" cy="137" r="70" fill="#d1e5eb"/><circle cx="380" cy="137" r="57" fill="#427286"/><circle class="scanGlow" cx="380" cy="137" r="48" stroke="#85f2cb" stroke-width="5" fill="none"/><rect x="349" y="49" width="66" height="13" rx="5" fill="#56a397"/><path d="M226 194h77v54h-77z" fill="#88b7bf"/><g class="scanBed"><rect x="160" y="166" width="215" height="31" rx="12" fill="#fefefe"/><rect x="160" y="158" width="215" height="15" rx="7" fill="#47a598"/></g>',
  '<path d="M350 247V39h81v25M300 248h100" stroke="#456879" stroke-linecap="round" stroke-linejoin="round" stroke-width="10" fill="none"/><rect x="395" y="56" width="72" height="99" rx="14" stroke="#749ca3" stroke-width="4" fill="#fff"/><rect x="401" y="83" width="60" height="66" rx="8" fill="#8bd7f5"/><path d="M431 154v22m0 31q-3 35 66 23t73 25" stroke="#547885" stroke-width="5" fill="none"/><rect x="417" y="172" width="28" height="41" rx="10" fill="white"/><circle class="ivDrop" cx="431" cy="180" r="6" fill="#368aba"/>',
]
function stage(i, teen) {
  return (
    '<svg class="movieStage" viewBox="0 0 600 278" role="img" aria-label="' +
    films[i][0] +
    '"><rect width="600" height="278" fill="#dff1f6"/><circle cx="59" cy="52" r="30" fill="#fff7cb"/><path d="M0 166L118 51l80 77 42-35 182 138H0" fill="#c1e0e8"/><path d="M0 230Q240 211 600 227V278H0" fill="#b3d8cf"/><ellipse cx="359" cy="250" rx="158" ry="9" fill="#96c2b9"/>' +
    scenes[i] +
    (teen ? '' : star) +
    '</svg>'
  )
}
export function theatre(node, index, teen, speak) {
  const [title, url, lines] = films[index]
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  node.innerHTML =
    '<h2>' +
    title +
    '</h2><div class="movie">' +
    stage(index, teen) +
    '<div class="caption" aria-live="polite"></div></div><div class="choices movieControls"><button data-film="back">← Артқа</button><button class="primary" data-film="play">Бастау</button><button data-film="next">Келесі →</button><button data-film="again">Қайталау</button><button data-film="voice">Дауыстап оқу</button></div><p class="voiceStatus" role="status"></p><a target="_blank" rel="noreferrer" href="' +
    url +
    '">Дереккөз ↗</a>'
  let at = 0,
    timer,
    playing = false
  const el = (k) => node.querySelector('[data-film="' + k + '"]')
  function render() {
    node.querySelector('.caption').textContent = at + 1 + ' / 3 · ' + lines[at]
    node.querySelector('.movie').classList.toggle('rolling', playing && !still)
    node.querySelector('.movie').dataset.frame = at
    el('play').textContent = playing ? 'Кідірту' : at === 2 ? 'Басынан' : 'Бастау'
    el('back').disabled = !at
    el('next').disabled = at === 2
  }
  function pause() {
    clearInterval(timer)
    playing = false
    if (node.isConnected) {
      window.speechSynthesis?.cancel()
      render()
    }
  }
  function run() {
    playing = true
    render()
    timer = setInterval(() => {
      if (!node.isConnected || document.hidden || at === 2) {
        pause()
        return
      }
      at++
      render()
    }, 6800)
  }
  node.onclick = (e) => {
    const cmd = e.target.dataset.film
    if (!cmd) return
    const was = playing
    pause()
    if (cmd === 'voice') {
      speak(lines[at], node.querySelector('.voiceStatus'))
      return
    }
    if (cmd === 'play' && was) return
    if (cmd === 'back') at = Math.max(0, at - 1)
    if (cmd === 'next') at = Math.min(2, at + 1)
    if (cmd === 'again' || (cmd === 'play' && at === 2)) at = 0
    if (cmd === 'again' || cmd === 'play') run()
    else render()
  }
  render()
  return pause
}
export function quietMusic(node) {
  let audio,
    gain,
    timer,
    beat = 0
  const toggle = node.querySelector('[data-music]')
  const volume = node.querySelector('input[type=range]')
  function stop() {
    clearInterval(timer)
    if (audio) {
      audio.close()
      audio = null
    }
    toggle.textContent = 'Әуенді қосу'
  }
  function tone() {
    if (!node.isConnected || document.hidden) {
      stop()
      return
    }
    const now = audio.currentTime
    const melody = [
      293.66, 369.99, 440, 493.88, 440, 369.99, 329.63, 293.66, 246.94, 293.66, 369.99, 329.63,
    ]
    const freq = melody[beat++ % melody.length]
    for (const hz of [freq, freq / 2]) {
      const o = audio.createOscillator(),
        a = audio.createGain()
      o.frequency.value = hz
      a.gain.setValueAtTime(0, now)
      a.gain.linearRampToValueAtTime(0.11, now + 0.15)
      a.gain.exponentialRampToValueAtTime(0.0002, now + 2.8)
      o.connect(a).connect(gain)
      o.start(now)
      o.stop(now + 3)
    }
  }
  toggle.onclick = () => {
    if (audio) {
      stop()
      return
    }
    if (!window.AudioContext) {
      toggle.textContent = 'Дыбыс қолжетімсіз'
      return
    }
    audio = new AudioContext()
    gain = audio.createGain()
    gain.connect(audio.destination)
    gain.gain.value = Number(volume.value)
    audio.resume()
    tone()
    timer = setInterval(tone, 900)
    toggle.textContent = 'Әуенді тоқтату'
  }
  volume.oninput = () => {
    if (audio) gain.gain.setTargetAtTime(Number(volume.value), audio.currentTime, 0.05)
  }
  return stop
}
