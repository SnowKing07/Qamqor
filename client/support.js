export const support = `<section id="crisis" class="panel"><h2>Психологиялық қолдау</h2><h3>111 · Қазақстан бойынша</h3><p>Отбасы, әйелдер мен балалардың құқықтарын қорғау мәселелері бойынша байланыс орталығы. Психологиялық қолдау · қазақша және орысша · тәулік бойы.</p><a href="https://www.gov.kz/situations/677/1457" target="_blank" rel="noreferrer">gov.kz · Дереккөз</a><p>Бұл сайт қоңырау шалмайды және өтініш жібермейді.</p></section>`
const offers = [
  [
    'Кітап керуені',
    'Алматы',
    'Оқу',
    'Еріктілер',
    'Үйде немесе ауруханада оқитын балаларға кітап беру',
    'Сыныбы мен оқу тілін көрсетіңіз',
    'Айына екі кітап',
  ],
  [
    'Бірге барайық',
    'Астана',
    'Қозғалыс',
    'Еріктілер',
    'Қабылдауға бірге баратын көмекші',
    'Кездесу уақыты мен бағыт',
    'Жұмыс күндері, қала ішінде',
  ],
  [
    'Тірек себеті',
    'Қызылорда',
    'Күтім',
    'Қор',
    'Күтімге қажет тұрмыстық заттар',
    'Қажетті заттардың тізімі',
    'Қордағы заттарға байланысты',
  ],
  [
    'Жылы әңгіме',
    'Онлайн',
    'Күтім',
    'Тегін қызмет',
    'Жақынына қарайтын ересектерге әңгіме тобы',
    'Құжат қажет емес',
    'Аптасына бір рет',
  ],
  [
    'Жүрек мектебі',
    'Алматы',
    'Кардиология',
    'Тегін қызмет',
    'Күнделік жүргізу бойынша семинар',
    'Алдын ала тақырыпты таңдаңыз',
    'Топта 10 орын',
  ],
  [
    'Оқу сөмкесі',
    'Астана',
    'Оқу',
    'Қор',
    'Ұзақ ем қабылдайтын оқушыларға оқу құралдары',
    'Сынып және құралдар тізімі',
    'Оқу жылының басында',
  ],
]
export const catalogue = `<section class="panel" id="catalog"><h2>Тегін көмек</h2><p>Оқу каталогы. Ұйымдар ойдан шығарылған.</p>
 <div class="filters">${['Қала', 'Бағыт', 'Көмек түрі'].map((title, i) => `<label>${title}<select><option value="">Барлығы</option>${[...new Set(offers.map((x) => x[i + 1]))].map((x) => `<option>${x}</option>`).join('')}</select></label>`).join('')}</div>
 <label class="check"><input id="favOnly" type="checkbox">Сақталғандар</label><div id="results"></div></section>
 <section class="panel" id="consult"><h2>Онлайн кеңес · оқу үлгісі</h2><p>Бұл нақты қабылдау емес. Ешкімге сұрау жіберілмейді.</p>
 <div class="filters"><label>Маман<select><option>Арай · психолог</option><option>Самат · отбасы кеңесшісі</option></select></label><label>Уақыт<select><option>10:30</option><option>14:00</option><option>16:30</option></select></label></div>
 <button>Уақытты таңдау</button><output></output></section>`
export function bindSupport(root, id) {
  const area = root.querySelector('#catalog'),
    key = 'saved-' + id
  let saved = new Set(JSON.parse(localStorage.getItem(key) || '[]'))
  const filters = [...area.querySelectorAll('select')]
  const draw = () => {
    area.querySelector('#results').innerHTML =
      offers
        .map(([name, city, dir, type, text, docs, limits], i) => {
          if (
            filters.some((s, j) => s.value && s.value !== offers[i][j + 1]) ||
            (area.querySelector('input').checked && !saved.has(i))
          )
            return ''
          return `<article class="entryRow"><small>${city} · ${dir} · ${type}</small><h3>${name}</h3><p>${text}</p><details><summary>Шарттары</summary>${docs}. ${limits}.</details><button data-fav="${i}" aria-pressed="${saved.has(i)}">${saved.has(i) ? '✓ Сақталды' : 'Сақтау'}</button></article>`
        })
        .join('') || '<p>Нәтиже жоқ.</p><button data-all>Барлығын көрсету</button>'
  }
  area.onchange = draw
  area.onclick = (e) => {
    if ('fav' in e.target.dataset) {
      const i = Number(e.target.dataset.fav)
      if (saved.has(i)) saved.delete(i)
      else saved.add(i)
      localStorage.setItem(key, JSON.stringify([...saved]))
      draw()
    }
    if (e.target.hasAttribute('data-all')) {
      filters.forEach((s) => (s.value = ''))
      area.querySelector('input').checked = false
      draw()
    }
  }
  draw()
  const consult = root.querySelector('#consult')
  consult.querySelector('button').onclick = () =>
    (consult.querySelector('output').textContent =
      'Оқу үлгісі · ' + [...consult.querySelectorAll('select')].map((x) => x.value).join(' · '))
}
