import {localize,language} from './locale.js'
import { theatre, filmNames, quietMusic } from './learning-theatre.js'
export const lessons = {
  count: [
    'Санау · 1-сынып',
    'Жұлдыздарды санайық',
    'Әр жұлдызды бір рет сана. Соңғы сан жұлдыздардың санын көрсетеді.',
    ['⭐ ⭐ ⭐', ['2', '3', '4'], 1, 'Бір, екі, үш.'],
    ['⭐ ⭐ ⭐ ⭐ ⭐', ['4', '6', '5'], 2, 'Үшке екіні қоссақ, бес болады.'],
  ],
  time: [
    'Математика · 2-сынып',
    'Сағат пен минут',
    'Бір сағатта 60 минут бар. Жарты сағат — 30 минут.',
    [
      'Сағат 10:00. Жарты сағаттан кейін сағат неше болады?',
      ['10:30', '10:15', '11:00'],
      0,
      '10:00-ге 30 минут қосамыз.',
    ],
    ['15:40-тан 16:00-ге дейін неше минут бар?', ['40', '20', '10'], 1, '60 − 40 = 20.'],
  ],
  text: [
    'Әдебиеттік оқу · 4-сынып',
    'Кішкентай оқиға',
    'Айша терезе алдына су құйылған ыдыс қойды. Күн ыстық еді. Сәлден кейін бір торғай ұшып келіп, су ішті.',
    ['Торғай нені көрді?', ['Жем', 'Су', 'Ұя'], 1, 'Құс ыдыстан су ішті.'],
    [
      'Мәтінге лайық атауды таңда.',
      ['Қысқы ойын', 'Жаңа кітап', 'Торғайға қамқорлық'],
      2,
      'Әңгімеде қыздың құсқа жасаған жақсылығы суреттелген.',
    ],
  ],
  fractions: [
    'Математика · 5-сынып',
    'Бөлшектер',
    'Төрт тең бөліктің біреуі 1/4 деп жазылады. Бөлімдері бірдей бөлшектерді қосқанда алымдарын қосамыз.',
    ['1/4 + 2/4 = ?', ['3/8', '2/4', '3/4'], 2, 'Бөлімі 4 болып қалады.'],
    ['2/6 + 3/6 = ?', ['5/6', '5/12', '1/6'], 0, 'Екі мен үшті қосамыз.'],
  ],
  speed: [
    'Физика · 7-сынып',
    'Орташа жылдамдық',
    'Жүрілген жолды оған кеткен уақытқа бөлеміз. Мысалы, 6 км жолды 2 сағатта жүрсек, орташа жылдамдық 3 км/сағ болады.',
    [
      '15 км жолға 3 сағат кетті. Орташа жылдамдық қанша?',
      ['45 км/сағ', '5 км/сағ', '12 км/сағ'],
      1,
      '15 ÷ 3 = 5.',
    ],
    ['4 км/сағ жылдамдықпен 2 сағатта қанша жол жүреміз?', ['8 км', '2 км', '6 км'], 0, '4 × 2 = 8.'],
  ],
  probability: [
    'Алгебра · 9-сынып',
    'Ықтималдық',
    'Тең мүмкіндікті нәтижелер үшін қолайлы нәтижелер санын барлық нәтижелер санына бөлеміз.',
    [
      'Әділ текшені лақтырғанда жұп сан түсу ықтималдығы қандай?',
      ['1/6', '1/2', '1/3'],
      1,
      '2, 4, 6 — алты нәтиженің үшеуі.',
    ],
    [
      'Сол текшеде 5-тен үлкен сан түсу ықтималдығы қандай?',
      ['1/6', '2/6', '5/6'],
      0,
      'Тек 6 саны сәйкес келеді.',
    ],
  ],

  percent: [
    'Математика · 6-сынып',
    'Пайызды есептеу',
    'Бір пайыз — жүзден бір бөлік. Мысалы, 80 санының 10%-ы 8 болады.',
    ['50 санының 10%-ы', ['5', '10', '15'], 0, '50 × 10 / 100 = 5'],
    ['80 санының 25%-ы', ['10', '20', '40'], 1, '25% — төрттен бір бөлік. 80 / 4 = 20'],
  ],
  english: [
    'Ағылшын тілі · 7-сынып',
    'Өткен шақ',
    'Past Simple өткен уақытта аяқталған іс туралы айтады. Мысалы, I played yesterday.',
    [
      'Yesterday I … a book.',
      ['read', 'reads', 'reading'],
      0,
      'Read сөзінің өткен шақтағы жазылуы өзгермейді.',
    ],
    ['We … to school last week.', ['go', 'went', 'going'], 1, 'Go етістігінің өткен шақ түрі — went.'],
  ],
  algebra: [
    'Алгебра · 8-сынып',
    'Квадрат түбір',
    'Теріс емес санның арифметикалық квадрат түбірі де теріс емес. Мысалы, √49 = 7, өйткені 7 × 7 = 49.',
    ['√81 = ?', ['8', '9', '18'], 1, '9 × 9 = 81'],
    ['√144 = ?', ['12', '14', '72'], 0, '12 × 12 = 144'],
  ],

  math: [
    'Математика · 2-сынып',
    'Ондықтан өту',
    '8 + 5 = 8 + 2 + 3 = 13. Алдымен онға дейін толықтыр.',
    ['9 + 4 = ?', ['12', '13', '14'], 1, '9 + 1 + 3 = 13'],
    ['7 + 6 = ?', ['13', '12', '15'], 0, '7 + 3 + 3 = 13'],
  ],
  words: [
    'Қазақ тілі · 3-сынып',
    'Зат есімді тап',
    'Зат есім кім? немесе не? деген сұраққа жауап береді. Мысалы, бала, дала.',
    ['Не? деген сұраққа жауап беретін сөз', ['жасыл', 'өсті', 'ағаш'], 2, 'Ағаш — заттың атауы.'],
    ['Кім? деген сұраққа жауап беретін сөз', ['мұғалім', 'үлкен', 'жазды'], 0, 'Мұғалім — адам.'],
  ],
  nature: [
    'Жаратылыстану · 5-сынып',
    'Судың күйі',
    'Су қатты, сұйық және газ күйінде кездеседі. Мұз ерігенде суға айналады.',
    ['Мұз қай күйде?', ['Сұйық', 'Қатты', 'Газ'], 1, 'Мұз — қатты су.'],
    ['Су буы қай күйде?', ['Қатты', 'Сұйық', 'Газ'], 2, 'Бу — газ күйіндегі су.'],
  ],
}
export const pain = ['Ауырмайды', 'Сәл ауырады', 'Ауырады', 'Қатты ауырады', 'Өте қатты ауырады']
export const faces = ['🙂', '😐', '🙁', '😣', '😢']
export function speak(text, feedback) {
  const unavailable = () => {
    if (feedback?.isConnected)
      feedback.textContent = 'Дыбыс қолжетімсіз. Қазақ тіліндегі дауысты құрылғы баптауларынан тексеріңіз.'
  }
  if (!window.speechSynthesis) return unavailable()
  speechSynthesis.cancel()
  const msg = new SpeechSynthesisUtterance(localize(text))
  msg.lang = language()==='ru'?'ru-RU':'kk-KZ'
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === language())
  const voice = voices.find((v) => v.localService) || voices[0]
  if (voice) msg.voice = voice
  msg.rate = 0.92
  msg.onerror = (e) => {
    if (!['interrupted', 'canceled'].includes(e.error)) unavailable()
  }
  if (feedback) feedback.textContent = ''
  speechSynthesis.speak(msg)
}
export function scale(val, attr = 'data-pain') {
  return `<div class="pain-scale">${pain.map((label, i) => `<button ${attr}="${i}" aria-pressed="${val === i}"><span>${faces[i]}</span>${label}</button>`).join('')}</div>`
}
const questions = [
  'Мені қайда апарасыз?',
  'Жақыным қайда отыра алады?',
  'Қолымды қайда қояйын?',
  'Дыбыстан қорықсам, сізге қалай белгі беремін?',
  'Қолымды қалай ұстайын?',
]
const tour = [
  ['Кіреберіс', 'Алдымен сені ересек адам қарсы алады. Түсінбесең, «Не болады?» деп сұрай аласың.', 'walk'],
  [
    'Палата',
    'Мұнда демалуға, кітап оқуға, жақыныңмен сөйлесуге болады. Жаныңдағы ересек адамнан көмек сұрауға болады.',
    'wardPic',
  ],
  [
    'Тексеру бөлмесі',
    'Қан қысымын өлшеу үшін қолыңа жұмсақ бау тағады. Ол біраз қысып, қайта босайды.',
    'cuff',
  ],
  [
    'МРТ',
    'Үстел үлкен түтікке кіреді. Аппарат қатты дыбыс шығаруы мүмкін. Маманмен қалай сөйлесуге болатынын алдын ала сұра.',
    'mriPic',
  ],
  [
    'Тамшылатқыш',
    'Кішкентай түтікше арқылы сұйықтық беріледі. Қобалжысаң немесе ауырып кетсе, қасыңдағы ересекке айт.',
    'kin',
  ],
]
const clips = [
  [
    'Ерікті · Асыл',
    'Сәлем, досым! Бүгін саған бір уыс күн шуағын жіберемін. Күнің жылы өтсін!',
    'Привет, друг! Посылаю тебе горсть солнечных лучей. Пусть день будет тёплым!',
  ],
  [
    'Жүгіруші · Нұрлан',
    'Өз ырғағыңмен. Кейде бір қадамның өзі үлкен жеңіс болады. Демалуға да уақыт бөл!',
    'В своём темпе. Иногда даже один шаг — большая победа. Оставь время и на отдых!',
  ],
  [
    'Суретші · Жанар',
    'Қиялыңа ерік бер! Бір парақ қағазға бүтін бір әлем сыяды. Өзіңе ұнайтын түсті таңда.',
    'Дай волю фантазии! Целый мир помещается на одном листе бумаги. Выбери любимый цвет.',
  ],
]
export function classroom(node, key, progress, teen = false) {
  const stored = key ? 'study-' + key : ''
  let state = stored ? JSON.parse(sessionStorage.getItem(stored) || '{}') : {}
  const save = () => {
    if (stored) sessionStorage.setItem(stored, JSON.stringify(state))
  }
  const report = (lesson, result) => progress?.(lesson, result)
  const btn = (k, title) => `<button type="button" data-learn="${k}">${title}</button>`
  let grade = 'all',
    subject = ''
  let release = null
  function show(page = 'home') {
    release?.()
    release = null
    let body = ''
    if (page === 'home') {
      body = `<div class="qart ${teen ? 'booklet' : 'schoolPic'} lessonArt"></div><h2>Қысқа сабақтар</h2>
 <label class="lessonSubject">Пән<select id="subject"><option value="">Барлық пәндер</option>${[...new Set(Object.values(lessons).map((l) => l[0].split(' · ')[0]))].map((s) => `<option ${s === subject ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
 <div class="choices grades">${[
   ['all', 'Барлығы'],
   ['first', '1–4 сынып'],
   ['second', '5–9 сынып'],
   ['resume', 'Бастағаным'],
 ]
   .map(
     ([id, label]) => `<button data-learn="grade:${id}" aria-pressed="${grade === id}">${label}</button>`,
   )
   .join('')}</div><div class="lessonList">${
   Object.entries(lessons)
     .filter(([, l]) => !subject || l[0].split(' · ')[0] === subject)
     .filter(
       ([id, l]) =>
         grade === 'all' ||
         (grade === 'resume'
           ? state[id] === 1
           : grade === 'first'
             ? parseInt(l[0].split('·')[1]) <= 4
             : parseInt(l[0].split('·')[1]) > 4),
     )
     .sort((a, b) => parseInt(a[1][0].split('·')[1]) - parseInt(b[1][0].split('·')[1]))
     .map(([id, l]) =>
       btn(id, l[0] + ' · ' + l[1] + '　' + (state[id] === 2 ? '✓' : state[id] ? '1 / 2' : '→')),
     )
     .join('') || '<p>Сабақ табылмады. Басқа пәнді немесе сыныпты таңда.</p>'
 }</div>
 <h2>Ауруханаға саяхат</h2><div class="choices">${tour.map(([title], i) => btn('tour' + i, title)).join('')}</div>
 <h2>${teen ? 'Қысқа түсіндірмелер' : 'Жұлдызбен бірге'}</h2><div class="choices">${filmNames.map((name, i) => btn('film' + i, name)).join('')}</div>
 <h2>Бейнесәлем</h2><p>Ойдан шығарылған кейіпкерлердің бейнеашықхаттары</p><div class="choices">${clips.map(([name], i) => btn('clip' + i, name)).join('')}</div>
 <h2>Тыныштық бұрышы</h2><div class="choices">${btn('calm', 'Әуе шары')}${btn('story', 'Ертегі тыңдау')}</div>`
    } else if (Object.hasOwn(lessons, page)) {
      const l = lessons[page],
        index = state[page] || 0,
        q = l[3 + index]
      body = `<p>${l[0]}</p><h2>${l[1]}</h2><strong>Мақсат · ${l[1]} тақырыбын түсініп, екі тапсырманы орындау.</strong><p>${l[2]}</p>${q ? `<h3>${index + 1}/2 · ${q[0]}</h3><div class="choices">${q[1].map((x, i) => btn('answer:' + page + ':' + i, x)).join('')}</div><p role="status"></p>` : `<p>✓ Екі тапсырманы да орындадың!</p>${btn('again:' + page, 'Қайталау')}`} ${progress ? btn('ask:' + page, 'Мұғалімге сұрақ белгілеу') : ''}`
      if (!index) report(page, 'started')
    } else if (page.startsWith('tour')) {
      const i = +page.slice(4),
        [title, desc, pic] = tour[i]
      body = `<section class="tour"><div class="qart ${teen && pic === 'foal' ? 'hills' : pic}"></div><div><small>${i + 1} / 5</small><h2>${title}</h2><p>${desc}</p><details><summary>Қандай сұрақ қоя аламын?</summary><p>«${questions[i]}»</p></details>${i ? btn('tour' + (i - 1), '← Артқа') : ''} ${btn('voice', 'Тыңдау')} ${btn('tour' + ((i + 1) % 5), i === 4 ? 'Басынан' : 'Келесі →')}</div></section>`
    } else if (page.startsWith('film')) {
      body = '<section class="filmPanel"></section>'
    } else if (page.startsWith('clip')) {
      const i = +page.at(-1),
        [name, kk, ru] = clips[i]
      body = `<h2>${name}</h2><video controls playsinline preload="none" aria-label="${name}" src="/greeting-${i}.webm" style="width:100%;max-width:760px;aspect-ratio:16/9;border-radius:16px"></video><p>${kk}</p><details class="ruTranscript" translate="no" lang="ru"><summary>Русский текст</summary>${ru}</details>`
    } else if (page === 'calm') {
      body = `<h2>Әуе шары</h2><div class="breath"></div><div class="stillBreath"><span>◯<br>Дем ал</span><span>○<br>Дем шығар</span></div><p>Өзіңе ыңғайлы болса, шар үлкейгенде дем ал, кішірейгенде дем шығар. Қалаған кезде тоқта.</p>${btn('pause', 'Тоқтату / Жалғастыру')} ${btn('still', 'Суретпен көрсету')}<p>Иығыңды босат. Өзіңе ыңғайлы қалыпта сәл тынық.</p><button data-music>Әуенді қосу</button><label>Дыбыс деңгейі<input type="range" min="0" max="1" value="0.35" step="0.05"></label>`
    } else if (page === 'story') {
      body = `<h2>Құлын мен жұлдыз</h2><div class="qart foal"></div><p>Кішкентай құлын аспаннан бір жарық жұлдызды көрді. «Сен алыстасың ба?» — деді ол. Жұлдыз көлге шағылып, дәл қасына түсті. Құлын жымиып, жұмсақ шөпке жата кетті. Дала тынышталып, тәтті ұйқыға кетті.</p>${btn('voice', 'Тыңдау')}`
    }
    node.innerHTML = `<div class="learning">${page !== 'home' ? btn('home', '← Сабақтар мен саяхат') : ''}${body}${body.includes('data-learn="voice"') ? btn('voicePause', 'Кідірту / Жалғастыру') + btn('stopVoice', 'Тоқтату') + '<p class="voiceStatus" role="status"></p>' : ''}</div>`
    if (page.startsWith('film'))
      release = theatre(node.querySelector('.filmPanel'), Number(page.slice(4)), teen, speak)
    if (page === 'calm') {
      release = quietMusic(node.querySelector('.learning'))
      if (matchMedia('(prefers-reduced-motion: reduce)').matches)
        node.querySelector('.learning').classList.add('noPulse')
    }
    if (['story', 'calm'].includes(page) || page.startsWith('film') || page.startsWith('tour')) {
      node
        .querySelector('.learning')
        .insertAdjacentHTML(
          'beforeend',
          '<div class="adultExit">' + btn('adult', 'Ересекке көрсету') + '</div>',
        )
    }
  }
  node.onchange = (e) => {
    if (e.target.id === 'subject') {
      subject = e.target.value
      show()
    }
  }
  node.onclick = (e) => {
    const b = e.target.closest('[data-learn]')
    if (!b) return
    const [cmd, id, v] = b.dataset.learn.split(':')
    if (cmd === 'voicePause') {
      if (window.speechSynthesis?.paused) speechSynthesis.resume()
      else if (window.speechSynthesis?.speaking) speechSynthesis.pause()
      return
    }
    window.speechSynthesis?.cancel()
    if (window.speechSynthesis?.paused) speechSynthesis.resume()
    if (cmd === 'grade') {
      grade = id
      if (id === 'all') subject = ''
      show()
      return
    }
    if (cmd === 'stopVoice') return
    if (cmd === 'voice') {
      speak(
        node.querySelector('p').textContent +
          ' ' +
          (node.querySelector('details[open] p')?.textContent || ''),
        node.querySelector('.voiceStatus'),
      )
      return
    }
    if (cmd === 'adult') {
      show('adultScreen')
      node
        .querySelector('.learning')
        .insertAdjacentHTML(
          'beforeend',
          '<h2>Маған көмек керек</h2><p>Қасымда біраз отыра аласыз ба?</p><p>Осы экранды қасыңдағы ересекке көрсет. Ешкімге хабар жіберілген жоқ.</p>',
        )
      return
    }
    if (cmd === 'still') {
      const still = node.querySelector('.learning').classList.toggle('noPulse')
      b.textContent = still ? 'Қозғалысты қосу' : 'Суретпен көрсету'
      return
    }
    if (cmd === 'pause') {
      node.querySelector('.breath').classList.toggle('paused')
      return
    }
    if (cmd === 'ask') {
      b.disabled = true
      Promise.resolve(report(id, 'question')).then((r) => {
        b.textContent = r ? 'Сұрақ жіберілді' : 'Жіберілмеді · Қайталау'
        b.disabled = !!r
      })
      return
    }
    if (cmd === 'again') {
      state[id] = 0
      save()
      show(id)
      return
    }
    if (cmd === 'answer') {
      const at = state[id] || 0,
        q = lessons[id][3 + at]
      const status = node.querySelector('[role=status]')
      if (+v !== q[2]) {
        status.textContent = 'Тағы бір рет байқап көр. ' + q[3]
        return
      }
      state[id] = at + 1
      save()
      if (at === 1) report(id, 'done')
      show(id)
      node.querySelector('h2').insertAdjacentHTML('afterend', '<p class="finished">Дұрыс! ' + q[3] + '</p>')
      return
    }
    show(cmd)
  }
  show()
}
