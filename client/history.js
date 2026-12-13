export function chart(records,period,today,active,helpers){
 const {esc,stat,label,time}=helpers
 const dates=Array.from({length:period},(_,i)=>new Date(Date.parse(today+'T12:00:00Z')-(period-1-i)*86400000).toISOString().slice(0,10))
 const groups=dates.map(d=>records.filter(r=>r.day===d))
 const max=Math.max(1,...groups.map(g=>g.length))
 const bars=dates.map((d,i)=>{const g=groups[i],counts=['done','late','miss','wait','due'].map(s=>g.filter(e=>stat(e)===s).length)
 return '<button class="bar '+(d===active?'selected':'')+'" data-date="'+d+'" aria-label="'+d+', '+g.length+' тапсырма"><span class="stack">'+counts.map((c,j)=>'<i class="s'+j+'" style="height:'+100*c/max+'%"></i>').join('')+'</span><small>'+Number(d.slice(8))+'</small></button>'}).join('')
 const list=records.filter(r=>r.day===active)
 return '<section class="panel"><div class="sectionhead"><h2>Күндер бойынша</h2><span>'+period+' күн</span></div><div class="chart">'+bars+'</div><div class="legend">● Уақытында　 ◐ Кеш　 ◆ Белгі жоқ　 ○ Уақыты әлі келген жоқ　 ◇ Белгі күтілуде</div></section><section class="panel"><h2>'+esc(active)+'</h2>'+ (list.map(e=>'<div class="row" tabindex="-1" id="event-'+esc(e.id)+'"><strong>'+time(e.due)+'</strong><span>'+esc(e.title)+(e.comment?' · '+esc(e.comment):'')+(e.result?' · '+esc(e.result)+(e.measured_at?' · Өлшенді '+esc(new Date(Date.parse(e.measured_at)+18000000).toISOString().slice(0,10))+' '+time(e.measured_at):''):'')+'</span><small>'+label[stat(e)]+(e.done?' · '+time(e.done):'')+'</small></div>').join('')||'<p>Бұл күні тапсырма жоқ.</p>')+'</section>'
}
