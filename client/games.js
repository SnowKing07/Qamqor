const symbols=['◆','●','▲','★','☀','♣','♥','✿']
function shuffle(a){
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const names={memory:'Жұбын тап',puzzle:'Суретті құрастыр',sequence:'Үлгіні жалғастыр'}
export function games(host,key,kind){
 const cache='game-'+key+'-'+kind
 let state=JSON.parse(sessionStorage.getItem(cache)||'null')
 function reset(level){
 const n=level+2
 state={level,first:null,matches:[],solved:false,order:kind==='memory'?shuffle([...symbols.slice(0,n*2),...symbols.slice(0,n*2)]):kind==='puzzle'?shuffle(Array.from({length:n*n},(_,i)=>i)):shuffle([...symbols]).slice(0,n)}
 if(kind==='puzzle'&&state.order.every((v,i)=>v===i))state.order.reverse()
 draw()
 }
 function draw(focus){
 const {order,first,matches,level}=state,n=level+2
 sessionStorage.setItem(cache,JSON.stringify(state))
 let content=''
 if(kind==='memory'){
 content=`<p>Бірдей екі белгіні аш.</p><div class="tiles">${order.map((v,i)=>`<button data-tile="${i}" aria-label="${i+1} · ${first===i||matches.includes(i)?v:'Жабық'}" ${matches.includes(i)?'disabled':''}>${first===i||matches.includes(i)?v:'?'}</button>`).join('')}</div>`
 }else if(kind==='puzzle'){
 content=`<p>Орындарын ауыстыру үшін екі бөлікті таңда. Нөмірлер ретімен орналасуы керек.</p><div class="puzzle" style="--n:${n}">${order.map((v,i)=>`<button data-tile="${i}" aria-pressed="${first===i}" aria-label="${i+1} орын, ${v+1} бөлік" style="background-size:${200*n}% ${200*n}%;background-position:${100*(v%n)/(2*n-1)}% ${100*Math.floor(v/n)/(2*n-1)}%"><span>${v+1}</span></button>`).join('')}</div>`
 }else {
 content=`<p>Келесі белгі қандай?</p><h2>${[...order,...order.slice(0,matches.length)].join('　')}　?</h2><div class="tiles">${[...order].sort().map(v=>`<button data-tile="${order.indexOf(v)}">${v}</button>`).join('')}</div>`
 }
 host.innerHTML=`<h2>${names[kind]}</h2><div class="choices">${['Оңай','Орташа','Күрделі'].map((t,i)=>`<button data-level="${i}" class="${level===i?'selected':''}">${t}</button>`).join('')}</div>${content}
 <p role="status">${state.solved?'Жарайсың! Аяқталды.':state.hint||''}</p><button data-level="${level}">Басынан бастау</button>`
 if(focus!=null)host.querySelector('[data-tile="'+focus+'"]')?.focus({preventScroll:true})
 }
 host.onclick=e=>{
 const b=e.target.closest('[data-level],[data-tile]')
 if(!b)return
 if(b.dataset.level!=null){reset(+b.dataset.level);return}
 if(state.solved)return
 const i=+b.dataset.tile,{first,order,matches}=state
 state.hint=''
 if(kind==='sequence'){
 if(i===matches.length)matches.push(i)
 else state.hint='Үлгіні басынан қарап көр.'
 state.solved=matches.length===order.length
 }else if(first===null){state.first=i}
 else{
 if(kind==='memory'){
 if(first!==i&&order[first]===order[i])matches.push(first,i)
 else if(first!==i)state.hint=order[first]+' және '+order[i]+' · Тағы байқап көр'
 state.solved=matches.length===order.length
 }else{
 ;[order[i],order[first]]=[order[first],order[i]]
 state.solved=order.every((x,j)=>x===j)
 }
 state.first=null
 }
 draw(i)
 }
 if(state)draw();else reset(0)
}
