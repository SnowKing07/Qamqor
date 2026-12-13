import ru from './locale-ru.js'

// Bind only display text. Keep form values, URL parameters and API data in their original language.
const preference = 'qamqor-language'
export function language() {
  return typeof document !== 'undefined' && document.documentElement.lang === 'ru' ? 'ru' : 'kk'
}
const escapeRegex = s => s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&')
const keys = Object.keys(ru).sort((a,b)=>b.length-a.length)
const phrases = new RegExp('(?<![\\p{L}])(?:'+keys.map(escapeRegex).join('|')+')(?![\\p{L}])','gu')
export function russian(value) {
  const text = String(value)
  if (!/[А-яІіӘәҚқӨөҮүҰұҒғҢң]/.test(text)) return text
  return text.replace(phrases, key => ru[key])
    .replace(/(\d+)-(класс)/g,'$1 $2')
    .replace(/(\d+)-(?:прибавляем|до) /g, (s)=>s.replace('-',' '))
}
export const localize = text => language()==='ru' ? russian(text) : text

const remembered = new WeakMap()
const attrs = ['aria-label','title','placeholder','alt','aria-valuetext']
const skip = 'script,style,code,pre,[translate=no],[contenteditable=true],.langChoice'
function update(node, name, parent) {
  const current = name ? node.getAttribute(name) : node.data
  if (!current || (!name && !current.trim())) return
  const records = remembered.get(node)
  const last = records?.get(name)
  const source = last?.display === current ? last.source : current
  if (!last && language()==='kk') return
  let display = localize(source)
  if (language()==='ru' && !name) {
    if (parent.matches('select[name=form] option, [data-unit]') && source === 'Дана') display = 'Штука'
    if (parent.matches('option, [data-energy]') && source === 'Жоғары') display = 'Высокий'
    if (parent.matches('.procedurePlan b') && source === 'Кейін') display = 'После процедуры'
    if (parent.id === 'termCount') {
      const count = parseInt(source,10)
      const unit = new Intl.PluralRules('ru').select(count)
      display = count + ' ' + ({one:'термин',few:'термина'}[unit] || 'терминов')
    }
  }
  if (display === current) {
    if (last && current!==last.display) records.delete(name)
    return
  }
  const values = records || new Map()
  values.set(name,{source,display})
  remembered.set(node, values)
  if (name) node.setAttribute(name,display)
  else {
    // An option without a value otherwise submits its translated label.
    if (parent.tagName==='OPTION' && !parent.hasAttribute('value')) parent.setAttribute('value', parent.value)
    node.data=display
  }
}
function render(node) {
  if (node.nodeType===3) {
    if (node.parentElement && !node.parentElement.closest(skip+',textarea')) update(node,'',node.parentElement)
    return
  }
  if (node.nodeType!==1 || node.closest(skip)) return
  if (node.matches('.langSlot')) {
    node.className='langChoice'
    node.setAttribute('role','group')
    node.innerHTML='<button type="button" data-lang="kk" lang="kk" aria-label="Қазақша" title="Қазақша">ҚАЗ</button><button type="button" data-lang="ru" lang="ru" aria-label="Русский" title="Русский">РУС</button>'
    mark(node)
    return
  }
  for(const name of attrs) if(node.hasAttribute(name)) update(node,name,node)
  if(node.tagName==='TEXTAREA') return
  for(const child of node.childNodes) render(child)
}
function mark(group) {
  group.setAttribute('aria-label',language()==='kk'?'Тіл':'Язык')
  for(const button of group.children) button.setAttribute('aria-pressed',String(button.dataset.lang===language()))
}
function apply(lang) {
  document.documentElement.lang = lang === 'ru' ? 'ru' : 'kk'
  render(document.querySelector('title'))
  render(document.body)
  document.querySelectorAll('.langChoice').forEach(mark)
}
if (typeof document !== 'undefined') {
  let saved
  try { saved=localStorage.getItem(preference) } catch {}
  apply(saved)
  document.addEventListener('click',e=>{
    const button=e.target.closest('.langChoice button')
    if(!button) return
    e.stopPropagation()
    const lang=button.dataset.lang
    if(lang===language())return
    window.speechSynthesis?.cancel()
    const restoreFocus = button.matches(':focus-visible')
    apply(lang)
    if (restoreFocus && !button.offsetWidth) button.parentElement.querySelector('[aria-pressed=false]').focus()
    try { localStorage.setItem(preference,lang) } catch {}

  },true)
  window.addEventListener('storage',e=>{if(e.key===preference) apply(e.newValue)})
  new MutationObserver(changes=>{
    for (const change of changes) {
      if(!change.target.isConnected) continue
      if(change.type==='childList') {
        for(const node of change.addedNodes) if(node.isConnected) render(node)
      } else if(change.type==='attributes'){
        if(!change.target.closest(skip)) update(change.target,change.attributeName,change.target)
      } else render(change.target)
    }
  }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs})
}
