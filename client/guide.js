import {localize,russian} from './locale.js'
import { support, catalogue, bindSupport } from './support.js'
const terms = [
  [
    'МРТ',
    'магниттік резонанс магнитно резонансная томография',
    'Магнит пен радиотолқындар арқылы ағзаның ішкі көрінісін алады.',
    'Мысалы, тізе буынының МРТ-сы.',
    'Металл бұйымдар мен импланттар туралы маманға алдын ала айтыңыз. Тексеру кезінде қатты дыбыс естілуі мүмкін. Әдетте 15–60 минут, кейде ұзағырақ. Соңында нәтижені қашан алатыныңызды сұраңыз.',
    'mri-scan',
  ],
  [
    'КТ',
    'компьютерлік компьютерная томография',
    'Рентген сәулесі арқылы дененің қабат-қабат суретін жасайды.',
    'Мысалы, кеуде қуысының КТ-сы.',
    'Алдын ала контраст қажет пе және қалай дайындалу керек екенін нақтылаңыз. Үстел сақина тәрізді аппараттан өтеді. Контраст берілсе, денеңіз жылуы мүмкін. Әдетте 10–20 минут. Кейін бақылау қажет пе екенін сұраңыз.',
    'ct-scan',
  ],
  [
    'Биопсия',
    'үлгі тін образец ткани',
    'Зертханада тексеру үшін жасуша не тіннің кішкентай үлгісін алу.',
    'Мысалы, тері биопсиясы.',
    'Ауырсынуды қалай басатынын дәрігерден сұраңыз. Үлгіні алу тәсілі мен сезімі дене бөлігіне байланысты. Кейбір түрі 30 минуттан аз уақыт алады. Кейін күтім тәртібі мен жауап мерзімін біліңіз.',
    'biopsy',
  ],
  [
    'Ота',
    'операция хирургия',
    'Хирург жасайтын емшара.',
    'Мысалы, жоспарлы ота.',
    'Кездесуде дайындық пен жансыздандыру туралы сұраңыз. Операцияның ұзақтығы, сезім және кейінгі күтім ота түріне байланысты. Қалпына келу жоспарын және үйге қашан шығуға болатынын нақтылаңыз.',
    'having-surgery',
  ],
  [
    'МӘМС',
    'осмс сақтандыру страховка',
    'Міндетті әлеуметтік медициналық сақтандыру.',
    'Мысалы, сақтандыру мәртебесін тексеру.',
  ],
  [
    'ТМККК',
    'гобмп кепілдік',
    'Тегін медициналық көмектің кепілдік берілген көлемі.',
    'Мысалы, қызметтің қай пакетке кіретінін сұрау.',
  ],
]
const blood = 'https://medlineplus.gov/lab-tests/complete-blood-count-cbc/'
terms.push(
  [
    'Жалпы қан талдауы',
    'оак общий анализ крови жқа cbc',
    'Қан жасушаларының саны мен кейбір ерекшеліктерін өлшейтін талдау.',
    'Мысалы, лейкоцит пен эритроцит санын көрсетеді.',
    null,
    blood,
  ],
  [
    'Гемоглобин',
    'гемоглобин hb hgb',
    'Эритроциттердің ішіндегі оттегін тасымалдайтын ақуыз.',
    'Талдауда Hb немесе HGB деп жазылуы мүмкін.',
    null,
    blood,
  ],
  [
    'Эритроциттер',
    'эритроциты rbc',
    'Оттегін тасымалдайтын қызыл қан жасушалары.',
    'RBC — олардың саны.',
    null,
    blood,
  ],
  [
    'Лейкоциттер',
    'лейкоциты wbc',
    'Ағзаның инфекциямен күресуіне қатысатын ақ қан жасушалары.',
    'WBC — олардың жалпы саны.',
    null,
    blood,
  ],
  [
    'Тромбоциттер',
    'тромбоциты plt',
    'Қанның ұюына қатысатын ұсақ бөлшектер.',
    'PLT — тромбоциттер саны.',
    null,
    blood,
  ],
  [
    'Гематокрит',
    'гематокрит hct',
    'Қан көлемінің қанша бөлігі эритроциттерге тиесілі екенін көрсетеді.',
    'Қысқаша атауы — HCT.',
    null,
    blood,
  ],
  [
    'MCV',
    'эритроциттің орташа көлемі средний объем эритроцита',
    'Эритроциттердің орташа көлемі.',
    'Жалпы қан талдауында кездеседі.',
    null,
    blood,
  ],
  [
    'Глюкоза',
    'сахар в крови глюкоза қанты glu',
    'Глюкоза — ағзаның негізгі энергия көзі болатын қант түрі.',
    'Талдау оның қандағы мөлшерін көрсетеді.',
    null,
    'https://medlineplus.gov/lab-tests/blood-glucose-test/',
  ],
  [
    'ЭКГ',
    'электрокардиограмма ecg ekg',
    'Жүректің электр белсенділігін тіркеу.',
    'Нәтижесі сызықтар түрінде көрінеді.',
    null,
    'https://medlineplus.gov/lab-tests/electrocardiogram/',
  ],
  [
    'УДЗ',
    'узи ультразвуковое исследование ультрадыбыс',
    'Дыбыс толқындары арқылы ағзаның ішкі көрінісін алу.',
    'Мысалы, құрсақ қуысының УДЗ-сы.',
    null,
    'https://medlineplus.gov/lab-tests/ultrasound/',
  ],
)
const cmp = 'comprehensive-metabolic-panel-cmp'
for (const [title, alias, meaning, source] of [
  ['Альбумин', 'albumin alb', 'Бауырда түзілетін қанның негізгі ақуызы.'],
  [
    'Жалпы ақуыз',
    'общий белок total protein',
    'Қандағы ақуыздардың жалпы мөлшері. Оған альбумин мен глобулиндер кіреді.',
  ],
  [
    'Кальций',
    'кальций calcium ca',
    'Сүйек пен тісте көп болатын минерал. Бұлшықет пен жүйке жұмысына да қажет.',
  ],
  [
    'Электролиттер',
    'электролиты натрий калий хлорид na k cl',
    'Сұйықтық тепе-теңдігін сақтауға қатысатын минералдар. Оларға натрий, калий және хлорид жатады.',
  ],
  [
    'Билирубин',
    'билирубин билирубин общий bilirubin',
    'Ескі эритроциттер ыдырағанда пайда болатын зат. Оның басым бөлігін бауыр ағзадан шығарады.',
  ],
  ['Креатинин', 'креатинин creatinine crea', 'Қаннан бүйрек сүзіп, несеппен шығаратын зат.'],
  ['Несепнәр азоты', 'азот мочевины bun', 'Қандағы несепнәр құрамындағы азот мөлшерін көрсететін талдау.'],
  [
    'Холестерин',
    'холестерин cholesterol холестерол',
    'Қанда және жасушаларда кездесетін май тәрізді зат.',
    'cholesterol-levels',
  ],
  [
    'Триглицеридтер',
    'триглицериды triglycerides tg',
    'Қанда кездесетін майдың бір түрі. Мөлшері липидтік талдауда көрсетіледі.',
    'cholesterol-levels',
  ],
  [
    'Гликирленген гемоглобин',
    'гликированный гемоглобин hba1c а1с a1c',
    'Соңғы екі-үш айдағы қандағы глюкозаның орташа деңгейін көрсетеді.',
    'hemoglobin-a1c-hba1c-test',
  ],
  [
    'С-реактивті ақуыз',
    'с-реактивный белок срб crp',
    'Ағзада қабыну болған кезде бауыр түзетін ақуыз. Талдау оның қандағы мөлшерін өлшейді.',
    'c-reactive-protein-crp-test',
  ],
])
  terms.push([
    title,
    alias,
    meaning,
    '',
    null,
    'https://medlineplus.gov/lab-tests/' + (source || cmp) + '/',
  ])
const rights = [
  [
    'Мүгедектікті белгілеу',
    'Емдеуші дәрігермен сараптамаға жолдама алу шарттарын талқылаңыз',
    'eGov тізімінен өз жағдайыңызға қажет құжаттарды тексеріңіз',
    'Медициналық-әлеуметтік сараптаманың қорытындысын алыңыз',
    'https://beta.egov.kz/services/3031?lang=kk',
  ],
  [
    'МӘМС · сақтандыру',
    'Сақтандыру мәртебесін тексеріңіз',
    'Қажетті қызмет пен жолдаманы нақтылаңыз',
    'Қызметтің пакетке кіретінін растаңыз',
  ],
  [
    'ТМККК · тегін көмек',
    'Қандай қызмет керегін жазыңыз',
    'Емханада қызметтің ТМККК тізіміне кіретінін сұраңыз',
    'Құжаттар мен қабылдау тәртібін нақтылаңыз',
  ],
  [
    'Тегін дәрі',
    'Дәрігермен диагноз бен санаттың тізімге сәйкестігін тексеріңіз',
    'Рецепт пен қажетті құжаттарды нақтылаңыз',
    'Дәріні қайдан және қашан алу керегін біліңіз',
  ],
  [
    'Шағым беру',
    'Оқиғаның күні мен мән-жайын жазып қойыңыз',
    'Жауаптар мен растайтын құжаттардың көшірмесін жинаңыз',
    'Мекеме әкімшілігіне немесе денсаулық сақтау басқармасына өтініш беру жолын таңдаңыз',
  ],
]
const details = [
  [
    'Медициналық-әлеуметтік сараптамаға жіберу мәселесі қаралғанда',
    'Жүйеде мәлімет болмаса, №031/е нысаны, тиісті құжаттардың көшірмелері мен салыстыруға арналған түпнұсқалары қажет болуы мүмкін.',
    'Сараптама қорытындысы және қажет болса әлеуметтік қолдау шаралары.',
  ],
  [
    'Міндетті әлеуметтік медициналық сақтандыру аясында қызмет алғыңыз келсе',
    'Мәртебе, қажет қызметтің атауы, дәрігер берген жолдама бар болса, оны дайындаңыз.',
    'Қызметті алу жолын немесе мәртебеңізді нақтылау үшін келесі қадамды білесіз.',
    'https://www.gov.kz/org/minfin/press/article/details/235401?lang=kk',
  ],
  [
    'Сақтандыру мәртебесіне қарамастан көрсетілетін көмекті нақтылағыңыз келсе',
    'Тексерудің атауы, жас тобы және скринингке шақыру бар болса, оны дайындаңыз.',
    'Қандай бағдарламаға жататынын білесіз. Мысалы, онкологиялық скринингтің өз нысаналы топтары бар.',
    'https://www.gov.kz/org/almaty-densaulyk/press/news/details/1126937',
  ],
  [
    'Дәрігер дәрі тағайындаса және жеңілдікті қамтамасыз етуге құқығыңыз болса',
    'Қолданыстағы электрондық рецепт пен дәрі беру орнын нақтылаңыз. QR-код рецепттің орнын баспайды.',
    'Дәріні алатын орын мен беру тәртібін білесіз.',
    'https://beta.egov.kz/situations/727/1509?lang=ru',
  ],
  [
    'Қызметке немесе дәрі беруге қатысты мәселе шешілмесе',
    'Күнін, жағдайды, бұрынғы өтініштің нөмірі мен жауаптарын жинаңыз. Құжаттарды бұл жерге жүктемеңіз.',
    'Ресми арнада өтінішті тіркеген соң, тіркеу нөмірін сақтаңыз.',
  ],
]
function procedure(index, text) {
  const sentences = text.split(/(?<=\.)\s+/)
  const parts = [
    [sentences[0], sentences.slice(1, 3).join(' '), sentences[3]],
    [sentences[0], sentences.slice(1, 4).join(' '), sentences[4]],
    [sentences[0], sentences.slice(1, 3).join(' '), sentences[3]],
    [sentences[0], sentences[1], sentences[2]],
  ][index]
  const prompts = [
    'Аппараттың ішінде маманмен қалай сөйлесе аламын?',
    'Маған контраст қажет пе?',
    'Үлгі қай жерден алынады және нәтижені кім түсіндіреді?',
    'Отадан кейін үйде қандай көмек қажет болады?',
  ]
  return `<h3>Мені не күтіп тұр?</h3><ol class="procedurePlan">${parts.map((p, i) => `<li><b>${['Алдында', 'Кезінде', 'Кейін'][i]}</b><p>${p}</p></li>`).join('')}</ol>
    <p>Нақты уақыт пен дайындық тәртібін дәрігерден біліңіз.</p>
    <p>${prompts[index]}</p><button class="quiet" data-question="${index}" data-specific="${prompts[index]}">Осы сұрақты таңдау</button> `
}
export function guide(id, esc) {
  return `<p>Оқу үлгісі · Жеке медициналық немесе құқықтық кеңес берілмейді.</p>
 <nav class="tabs"><a href="#words">Сөздік</a><a href="#rights">Құқықтарым</a><a href="#support">Қолдау</a><a href="#crisis">111</a><a href="#catalog">Тегін көмек</a></nav>
 <section id="words" class="panel"><h2>Мағынасы қандай?</h2><label>Қазақша немесе орысша термин<input type="search" id="term" placeholder="МРТ, гемоглобин, ОСМС…"></label>
 <div class="wordShortcuts"><button data-jump="МРТ">МРТ</button><button data-jump="КТ">КТ</button><button data-jump="Биопсия">Биопсия</button><button data-jump="Ота">Ота</button><button data-jump="">Барлығы</button></div><output id="termCount" aria-live="polite">${terms.length} термин</output><p><small>Нәтижені дәрігермен талқылаңыз. Сөздік диагноз қоймайды.</small></p>${terms.map(([title, alias, desc, sample, steps, url], i) => `<details class="term" data-term="${i}"><summary>${title}</summary><p>${desc} ${sample}</p>${url?.startsWith('https') ? `<a target="_blank" rel="noreferrer" href="${url}">MedlinePlus · ${title}</a>` : ''}${steps ? `${procedure(i, steps)}<a href="https://www.nhs.uk/tests-and-treatments/${url}/" rel="noreferrer" target="_blank">NHS · ${title}</a>` : ''}<p><button data-question="${i}">Дәрігерге сұрақ қосу</button></p></details>`).join('')}
 <div id="noTerm" hidden>Бұл сөз әзірге сөздікте жоқ. <button data-question="new">Дәрігерден сұрау</button></div></section>
 <section class="panel" id="rights"><h2>Қазақстандағы көмек</h2><p>Оқу үлгісі · 13.12.2026 · Редактордың тексеруі қажет. Өтініш жіберілмейді.</p>
 ${rights.map(([title, a, b, c, url], i) => `<details class="term"><summary>${title} <small></small></summary><p>${details[i][0]}</p><p><b>Дайындаңыз</b> · ${details[i][1]}</p>${[a, b, c].map((step, j) => `<label class="check"><input type="checkbox" data-step="${i}-${j}"> ${step}</label>`).join('')}<p><b>Нәтиже</b> · ${details[i][2]}</p><p>Бас тартса, себебін жазбаша сұрап, шағым беру мерзімін нақтылаңыз.</p><a target="_blank" rel="noreferrer" href="${url || details[i][3] || 'https://beta.egov.kz/org/almaty/faq/1?directions=_33934'}">Ресми дереккөз</a> <button class="quiet screen-only" data-print-one>Басып шығару</button></details>`).join('')}</section>
 <section class="panel" id="support"><h2>Жақыныңызға күтім жасау</h2><p>Бүгінгі істерді бөлісіңіз. Қай істі кім және қай уақытқа дейін атқаратынын бірге таңдаңыз. Демалыс уақытын да жоспарға енгізіңіз.</p><a href="/space?page=family&type=handoff&owner=${esc(id)}">Кезекшілікті ұсыну →</a>
 <h3>Психологиялық қолдау</h3><p>Өзіңізге не жақыныңызға қазір не қажет екенін бір сөйлеммен жазыңыз. Тыңдайтын адамды таңдап, әңгімеге ыңғайлы уақытты келісіңіз.</p><a href="/space?page=family&type=help&owner=${esc(id)}">Жақынымнан көмек сұрау →</a></section>${support}${catalogue}`
}
export function printOnly(node) {
  node.classList.add('print-target')
  window.addEventListener('afterprint', () => node.classList.remove('print-target'), { once: true })
  window.print()
}
export function bindGuide(root, id, visit, write) {
  bindSupport(root, id)
  const q = root.querySelector('#term'),
    normalize = (s) =>
      s
        .trim()
        .toLowerCase()
        .replace(/[-\s]+/g, ' ')
  q.oninput = (event) => {
    if (event?.isTrusted) {
      const url = new URL(location.href)
      if (url.searchParams.has('procedure')) {
        url.searchParams.delete('procedure')
        history.replaceState(history.state, '', url)
      }
    }
    const query = normalize(q.value)
    let found = 0
    root.querySelectorAll('[data-term]').forEach((el) => {
      el.hidden = !normalize(terms[el.dataset.term].slice(0, 2).flatMap(s=>[s,russian(s)]).join(' ')).includes(query)
      el.open = !!query && !el.hidden
      if (!el.hidden) found++
    })
    root.querySelector('#termCount').textContent = found + ' термин'
    root.querySelector('#noTerm').hidden = !!found
  }
  const initial = new URLSearchParams(location.search).get('procedure')
  if (['0', '1', '2', '3'].includes(initial)) {
    q.value = localize(terms[initial][0])
    q.oninput()
    root.querySelector('[data-term="' + initial + '"]').scrollIntoView({ block: 'nearest' })
  }
  root.querySelectorAll('[data-jump]').forEach(
    (button) =>
      (button.onclick = () => {
        const url = new URL(location.href)
        if (button.dataset.jump)
          url.searchParams.set('procedure', String(terms.findIndex((x) => x[0] === button.dataset.jump)))
        else url.searchParams.delete('procedure')
        history.replaceState(history.state, '', url)
        q.value = localize(button.dataset.jump)
        q.oninput()
        if (q.value) {
          for (const el of root.querySelectorAll('[data-term]')) {
            el.hidden = terms[el.dataset.term][0] !== button.dataset.jump
            el.open = !el.hidden
          }
          root.querySelector('#termCount').textContent = '1 термин'
        }
        root.querySelector('#words').scrollIntoView({ block: 'start' })
      }),
  )
  root.querySelectorAll('[data-question]').forEach((el) => {
    el.hidden = !write
    el.onclick = () =>
      visit(localize(
        el.dataset.specific
          ? terms[el.dataset.question][0] + ' · ' + el.dataset.specific
          : terms[el.dataset.question]?.[4]
            ? terms[el.dataset.question][0] +
              ' алдында қалай дайындаламын? Қанша уақыт кетеді және нәтижесін қашан аламын?'
            : (terms[el.dataset.question]?.[0] || q.value.slice(0, 180)) +
              ' деген не? Мен үшін нені білдіреді?',
      ))
  })
  root
    .querySelectorAll('[data-print-one]')
    .forEach((el) => (el.onclick = () => printOnly(el.closest('details'))))
  root.querySelectorAll('[data-step]').forEach((el) => {
    const key = 'steps-' + id + '-' + el.dataset.step
    el.checked = localStorage.getItem(key) === '1'
    const count = () =>
      (el.closest('details').querySelector('small').textContent =
        ' · ' + el.closest('details').querySelectorAll(':checked').length + '/3')
    el.onchange = () => {
      localStorage.setItem(key, el.checked ? '1' : '0')
      count()
    }
    count()
  })
}
