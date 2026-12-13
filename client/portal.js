import {support} from './support.js'
export const brand =
  '<a class="brand" href="/"><svg width="43" height="39" viewBox="0 0 48 44" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><ellipse cx="24" cy="22" rx="21" ry="16"/><path d="M8 12Q25 12 35 36M14 8Q33 13 43 28M40 12Q23 12 13 36M34 8Q15 13 5 28M3 20Q24 41 45 20"/></svg>Qamqor</a>'
export const roles = {
  aisha: ['Айша', 'Жеке күнделік', 'Бүгінгі жоспарды қарап, нәтижені жазыңыз.'],
  erasyl: ['Ерасыл', 'Отбасы', 'Айшаға кесте құрып, орындалуын бақылаңыз.'],
  ali: ['Әли', 'Бала · Аурухана', 'Күн тәртібін көріп, көмек сұраңыз.'],
  madina: ['Мадина', 'Мейіргер · Аурухана', 'Өтінішті қабылдап, нәтижесін белгілеңіз.'],
  dana: ['Дана', 'Ата-ана', 'Әлидің жағдайын біліп, Нұрға үйде көмектесіңіз.'],
  mira: ['Мира', 'Бала · Интернат', 'Күн тәртібі мен көмек.'],
  sara: ['Сара', 'Тәрбиеші · Интернат', 'Топтың өтініштерін қараңыз.'],
  asan: ['Асан', 'Бала · Балалар үйі', 'Күн тәртібі мен көмек.'],
  zhan: ['Жанар', 'Тәрбиеші · Балалар үйі', 'Топтың өтініштерін қараңыз.'],
  nur: ['Нұр', 'Бала · Үйде', 'Ата-анаға хабар беріңіз.'],
  director: ['Айгүл', 'Басшы · Аурухана', 'Бөлімнің жүктемесі мен жауап уақытын қараңыз.'],
  ainur: ['Айнұр', 'Екінші мейіргер', 'Ортақ кезекті тексеріңіз.'],
}
export function portal(step) {
  const card = (key, label, text) =>
    `<button class="scene ${key}" data-action="${key}"><strong>${label}</strong><span>${text}</span><b>${label}-ға өту　→</b></button>`
  const row = (k) =>
    `<button class="persona" data-action="enter" data-id="${k}"><i>${roles[k][0][0]}</i><span><strong>${roles[k][0]} · ${roles[k][1]}</strong><small>${roles[k][2]}</small></span>→</button>`
  return step
    ? `<section class="choose"><button class="quiet" data-action="portal">← Басты бет</button><h1>${step === 'adult' ? 'Qamqor' : 'Balazhan'}</h1><p>Оқу үлгісін таңдаңыз</p>${step === 'adult' ? row('aisha') + row('erasyl') : '<a href="/group">Отбасы немесе топ коды арқылы кіру →</a>'+['ali', 'madina', 'dana'].map(row).join('') + '<details><summary>Интернат, балалар үйі және басқа рөлдер</summary><p>' + Object.keys(roles).slice(5).map(row).join('') + '</p></details>'}</section>`
    : `<section class="portal"><h1>Күнделікті күтімді бірге жоспарлаңыз</h1><div class="landscapes">${card('adult', 'Qamqor', 'Отбасы үшін · Өзіңізге және жақындарыңызға арналған күтім күнделігі.')}${card('kids', 'Balazhan', 'Балалар үшін · Баланың күн тәртібі, көңіл күйі және ересектермен байланысы.')}</div><a href="/group">Отбасы, топ немесе палата коды арқылы кіру&nbsp;→</a><div class="example"><h2>Айша мен Ерасылдың күні</h2><p>08:00　Айша дәрісін қабылдады</p><p>12:00　Қабылдауға бірге бару керек</p><button data-example>Ерасылға тапсыру →</button></div><p>Жеке аккаунтыңыз бар ма? <button class="quiet" data-action="regular">Кіру немесе тіркелу</button></p><a class="showLink" href="/showcase">Үш рөлді бір экранда көру　→</a><section class="intro"><h2>Бір отбасы, бір жоспар</h2><div><article><h3>01　Күн тәртібі</h3>Істер мен дәрі қабылдау уақытын жоспарлаңыз. Қалған қорды бірден көріңіз.</article><article><h3>02　Ортақ қамқорлық</h3>Кімнің қашан көмектесетінін келісіп, отбасыңызға жазба қалдырыңыз.</article><article><h3>03　Баланың әлемі</h3>Бала көңіл күйін білдіреді, көмек сұрайды және шығармашылықпен айналысады.</article></div></section><div class="helpGrid">${support}<section class="faq"><h2>Жиі қойылатын сұрақтар</h2><details><summary>Жазбаларымды кім көреді?</summary><p>Күнделік иесі мен рұқсат берілген жақындары ғана. Оқу үлгісіне нақты деректер енгізбеңіз.</p></details><details><summary>Өтініш ауруханаға жіберіле ме?</summary><p>Жоқ. Оқу үлгісіндегі барлық өтініш осы жүйеде қалады.</p></details><details><summary>Жоба туралы</summary><p>Qamqor және Balazhan · Тұрсынғали Ерасыл</p></details></section></div></section>`
}
export function ask(message, yes, back = 'Артқа қайту') {
  return new Promise((resolve) => {
    const d = document.createElement('dialog')
    d.innerHTML =
      '<form method="dialog"><h2></h2><div class="buttonrow"><button value="ok" class="primary"></button><button value="cancel"></button></div></form>'
    d.querySelector('h2').textContent = message
    d.querySelector('.primary').textContent = yes
    d.querySelector('[value=cancel]').textContent = back
    document.body.append(d)
    d.onclose = () => {
      resolve(d.returnValue === 'ok')
      d.remove()
    }
    d.showModal()
  })
}
export async function enter(api, key) {
  await api('login', 'POST', { email: key + '@qamqor.demo', password: 'Qamqor2026' })
  location.assign(key === 'aisha' ? '/space' : key === 'erasyl' ? '/family' : '/balazhan')
}

document.addEventListener('click',e=>{if(e.target.matches('[data-example]')){e.target.textContent=e.target.dataset.example?'Ерасылға тапсыру →':'✓ Ерасыл бірге барады · Қайтару';e.target.dataset.example=e.target.dataset.example?'':'1'}})
