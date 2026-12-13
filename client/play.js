import {games} from './games.js'
import {speak} from './learning.js'
import { ask } from './portal.js'
const animals = ['🐴', '🐇', '🦊', '🐱', '🐼', '🐣']
const colors = ['#dff3ff', '#ffe2ce', '#d9f0cc', '#eee3ff']
const stories = [
  [
    '🌰',
    'Кішкентай дән',
    'Аян терезе алдына бір дән екті. Ертеңіне ештеңе көрінбеді. Ол күн сайын топырағын тексеріп, қажет кезде су құйып жүрді. Бір күні топырақ арасынан екі жасыл жапырақ көрінді. Аян күнделігіне «Бүгін менің бақшам оянды» деп жазды.',
  ],
  [
    '☁️',
    'Бұлт пен құлын',
    'Құлын көлеңкесін жоғалтып алып, аспанға қарады. Күнді бұлт жауып тұр екен. «Мен де сенімен жарысайын», — деді бұлт. Екеуі көлге дейін қатар жетті. Жел бұлтты ақырын әрі қарай алып кетті. Ал құлынның көлеңкесі қайтадан қасына келді.',
  ],
  [
    '⭐',
    'Бір аспан',
    'Әли терезеден ең жарық жұлдызды таңдады. Анасы да сол жұлдызға қарап отыр екен. Екеуі жұлдызға ат қойып, ертең бір-біріне оның суретін салуға келісті. Әли көк қарындашын жастығының жанына қойды.',
  ],
  [
    '🌷',
    'Досқа көмек',
    'Мира гүлдің суретін сала алмай қиналды. Сара оған бір шеңбер салуды ұсынды. Шеңбердің айналасына екеуі кезектесіп күлтелер қосты. Гүл алақандай болып өсті. «Көмек сұрағаным жақсы болды», — деп күлді Мира.',
  ],
]
const action = (id, t) => '<button type="button" data-play="' + id + '">' + t + '</button>'
export function styleFor(k) {
  const s = JSON.parse(localStorage.getItem('buddy-' + k) || '{}')
  return {
    icon: animals[s.icon] || animals[0],
    color: colors[s.color] || colors[0],
    name: s.name || 'Тұлпар',
    hat: ['', '🎀', '🎩', '🧢'][s.hat] || '',
  }
}
export function garden(model) {
  const count = new Set(
    model.records
      .filter((r) => r.kind === 'task' || r.kind === 'finish')
      .map((r) =>
        r.kind === 'finish'
          ? r.body.task
          : new Date(Date.parse(r.created) + 18000000).toISOString().slice(0, 10) + r.body.value,
      ),
  ).size
  const works=model.records.filter(r=>r.kind==='drawing').length
  const studies=Object.values(JSON.parse(sessionStorage.getItem('study-'+model.key)||'{}')).filter(n=>n===2).length
  const achievements=[count?'Күн тәртібі':'',works?'Суретші':'',studies?'Зерттеуші':''].filter(Boolean)
  const size=Math.min(100,48+(count+works+studies)*6)
  return `<section class="panel garden"><div class="gardenView"><div class="qart hills"></div><div class="qart foal" style="width:${size/2}%"></div></div><h2>Менің бағым · ${count+works+studies}</h2>
  <p>Сурет салып, сабақ оқып немесе ісіңді аяқтасаң, құлын өседі. Демалсаң да, ол сені күтеді.</p>
  <details><summary>Батылдық медальдары · ${achievements.length}</summary>${achievements.map(x=>'<span class="reward">★ '+x+'</span>').join('')||'Бірге бастайық!'}</details></section>`
}
export function playPage(model, esc) {
  const b = styleFor(model.key),
    family = ['ali', 'nur'].includes(model.key)
  return `<h1>Менің әлемім</h1><section class="panel"><div class="studio"><section><h3>Шеберхана</h3>${action('art',sessionStorage.getItem('sketch-'+model.key)?'Суретті жалғастыру':'Сурет салу')}${action('buddy','Кейіпкерім')}</section><section><h3>Ойындар</h3>${action('memory','Жұбын тап')}${action('puzzle','Суретті құрастыр')}${action('sequence','Үлгіні жалғастыр')}${action('odd','Артығын тап')}</section><section><h3>Кітап пен қолдау</h3>${action('books','Ертегілер')}${action('calm','Қорқып тұрмын')}${family?action('hug','Сағындым ♡'):''}</section></div><div id="activity" style="background:${b.color}"><h2>${b.icon} ${esc(b.name)}</h2>Бірге ойнайық! Жоғарыдан өзіңе ұнайтын істі таңда.</div></section>${garden(model)}<section class="panel"><h2>Суреттерім</h2><div class="gallery">${
    model.records
      .filter((r) => r.kind === 'drawing')
      .map(
        (r) =>
          '<figure><img alt="Сурет" src="' +
          r.body.image +
          '"><figcaption>' +
          (r.body.shared ? 'Жіберілді' : 'Жеке') +
          '</figcaption></figure>',
      )
      .join('') || 'Сурет сал да, осында сақта.'
  }</div></section>`
}
export async function playAction(cmd, model, el, post, esc) {
  const host = document.getElementById('activity'),
    key = 'buddy-' + model.key
  if (!host) return
  const draft='sketch-'+model.key
  if(['memory','sequence','puzzle'].includes(cmd)){games(host,model.key,cmd);host.scrollIntoView({block:'nearest'});return}
  host.onclick=null
  if (
    ['buddy', 'memory', 'odd', 'books', 'calm', 'hug', 'art'].includes(cmd) &&
    host.querySelector('canvas[data-dirty]') &&
    !(await ask('Сақталмаған сурет жоғалады.', 'Жалғастыру'))
  )
    return
  const family = ['ali', 'nur'].includes(model.key)
  const message = (t) => {
    host.innerHTML = '<h3>' + t + '</h3>'
  }
  if (cmd === 'buddy') {
    const b = styleFor(model.key)
    host.innerHTML =
      '<h2>' +
      b.hat +
      b.icon +
      ' ' +
      esc(b.name) +
      '</h2><label>Досыңның аты<input maxlength="20" value="' +
      esc(b.name) +
      '"></label><div class="choices">' +
      animals.map((a, i) => action('icon' + i, a)).join('') +
      '</div><div class="choices">' +
      ['Бас киімсіз', '🎀', '🎩', '🧢'].map((a, i) => action('hat' + i, a)).join('') +
      '</div><div class="choices">' +
      colors
        .map((c, i) =>
          action(
            'color' + i,
            '<span style="background:' +
              c +
              ';padding:.4rem">' +
              ['Көк', 'Шабдалы', 'Жасыл', 'Күлгін'][i] +
              '</span>',
          ),
        )
        .join('') +
      '</div>' +
      action('saveBuddy', 'Сақтау')
  } else if (/^(icon|hat|color)\d$/.test(cmd) || cmd === 'saveBuddy') {
    const s = JSON.parse(localStorage.getItem(key) || '{}')
    s.name = host.querySelector('input').value.trim() || 'Тұлпар'
    if (cmd !== 'saveBuddy') s[cmd.slice(0, -1)] = Number(cmd.at(-1))
    localStorage.setItem(key, JSON.stringify(s))
    const b = styleFor(model.key)
    host.style.background = b.color
    host.querySelector('h2').textContent =
      b.hat + b.icon + ' ' + b.name + (cmd === 'saveBuddy' ? ' · Сақталды' : '')
  } else if (cmd === 'books'){
    const index=sessionStorage.getItem('book-'+model.key)
    host.innerHTML=stories.map(([icon,title,p],i)=>`<details class="term" ${String(i)===index?'open':''}><summary>${title}</summary><p>${p}</p>${action('listen'+i,'Тыңдау')}${action('silence','Тоқтату')}</details>`).join('')
    host.querySelectorAll('details').forEach((d,i)=>d.ontoggle=()=>{if(d.open)sessionStorage.setItem('book-'+model.key,i)})
  }else if(cmd.startsWith('listen'))speak(stories[Number(cmd.at(-1))][2])
  else if(cmd==='silence')window.speechSynthesis?.cancel()
  else if (cmd === 'calm')
    host.innerHTML =
      '<h2>Сен жалғыз емессің</h2><p>Асықпай айналаңа қара. Өзіңе ұнайтын үш түсті тап. Қаласаң, жаныңдағы ересек адамға айт.</p><div class="clouds">☁️　☀️　☁️</div>' +
      action('books', 'Ертегі оқу') +
      ' <button data-cmd="tab" data-val="help">Көмек сұрау</button>'
  else if (cmd === 'hug') {
    await post({ kind: 'hug' })
    message('Анаңа құшағыңды жібердің ♡')
  } else if (cmd === 'art') {
    host.innerHTML =
      '<h2>Шеберхана</h2><div class="choices"><input aria-label="Түс" type="color" value="#196750"><select aria-label="Қылқалам"><option value="5">Жіңішке</option><option value="14">Қалың</option><option value="30">Өшіргіш</option></select>' +
      action('stamp', '🌷 Гүл') +
      action('undoArt','↶ Қайтару')+action('clear', 'Тазарту') +
      '</div><canvas width="560" height="330"></canvas><div class="choices">' +
      action('saveArt', 'Сақтау') +
      (family ? action('share', 'Анама жіберу') : '') +
      '</div><output></output>'
    const c = host.querySelector('canvas'),
      ctx = c.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    c.steps=[]
    c.remember=()=>{if(c.steps.length>=12)c.steps.shift();c.steps.push(ctx.getImageData(0,0,c.width,c.height))}
    c.persist=()=>{try{sessionStorage.setItem(draft,c.toDataURL());delete c.dataset.dirty;host.querySelector('output').textContent='Нобай сақталды'}catch{host.querySelector('output').textContent='Нобай сақталмады. Суретті сақтаңыз.'}}
    const old=sessionStorage.getItem(draft)
    if(old){const im=new Image();im.onload=()=>ctx.drawImage(im,0,0);im.src=old}
    c.onpointerup=c.onpointercancel=c.persist
    function point(e) {
      const r = c.getBoundingClientRect()
      return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height]
    }
    c.onpointerdown = (e) => {
      c.remember()
      c.dataset.dirty = '1'
      c.setPointerCapture(e.pointerId)
      ctx.beginPath()
      ctx.moveTo(...point(e))
      ctx.lineCap = 'round'
      ctx.lineWidth = +host.querySelector('select').value
      ctx.strokeStyle = ctx.lineWidth === 30 ? '#fff' : host.querySelector('input').value
      c.onpointermove(e)
    }
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) {
        ctx.lineTo(...point(e))
        ctx.stroke()
      }
    }
  } else if(cmd==='undoArt'){
    const c=host.querySelector('canvas')
    if(c.steps.length){c.getContext('2d').putImageData(c.steps.pop(),0,0);c.persist()}
  } else if (cmd === 'stamp' || cmd === 'clear') {
    const ctx = host.querySelector('canvas').getContext('2d')
    ctx.canvas.remember()
    ctx.canvas.dataset.dirty = '1'
    ctx.font = '58px Segoe UI Emoji'
    if (cmd === 'stamp') ctx.fillText('🌷', Math.random() * 470, 65 + Math.random() * 250)
    else {ctx.fillStyle='#fff';ctx.fillRect(0, 0, 560, 330)}
    ctx.canvas.persist()
  } else if (cmd === 'share' || cmd === 'saveArt') {
    if(cmd==='share'&&!await ask('Суретті анаңа жібересің бе?','Жіберу'))return
    const image = host.querySelector('canvas').toDataURL()
    await post({ kind: 'drawing', image, shared: cmd === 'share' })
    host.querySelector('output').textContent = cmd === 'share' ? 'Жіберілді' : family?'Сақталды. Көрмеге ұсыну үшін «Бірге» → «Шығармалар көрмесі» бөлімін аш.':'Сақталды'
    sessionStorage.removeItem(draft)
    delete host.querySelector('canvas').dataset.dirty
    const gallery = document.querySelector('.gallery')
    if (!gallery.children.length) gallery.textContent = ''
    gallery.insertAdjacentHTML('afterbegin', '<figure><img alt="Сурет" src="' + image + '"></figure>')
  } else if (cmd === 'odd') {
    const a = Math.floor(Math.random() * animals.length),
      i = Math.floor(Math.random() * 12)
    host.innerHTML =
      '<h2>Өзгеше жануарды тап</h2><div class="tiles">' +
      Array.from({ length: 12 }, (_, n) =>
        action(n === i ? 'win' : 'try', animals[(a + (n === i ? 1 : 0)) % animals.length]),
      ).join('') +
      '</div><output></output>'
  } else if (cmd === 'try') host.querySelector('output').textContent = 'Тағы байқап көр!'
  else if (cmd === 'win') host.innerHTML = '<h2>Дұрыс! ★</h2>' + action('odd', 'Тағы ойнау')
}
