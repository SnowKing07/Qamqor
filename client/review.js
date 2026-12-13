import {pressureGraph} from './measurements.js'
export function renderAgenda(week,kind,{esc,kinds,datestr,label,stat}){
 const options=Object.entries(kinds).map(([key,name])=>'<option value="'+key+'" '+(kind===key?'selected':'')+'>'+name+'</option>').join('')
 const sections=week.map(({date,items})=>{
   const visible=items.filter(item=>!kind||item.kind===kind)
   const entries=visible.map(item=>'<div class="agenda-entry"><time>'+esc(item.clock)+'</time><div><strong>'+esc(item.title)+'</strong><small>'+kinds[item.kind]+(item.due?' · '+label[stat(item)]:'')+'</small>'+(item.note?'<p>'+esc(item.note)+'</p>':'')+'</div></div>').join('')
   return '<section class="agenda-day"><h2>'+datestr(date)+'</h2>'+(entries||'<p class="muted">Тапсырма жоқ</p>')+'</section>'
 })
 return '<label class="kind-filter">Тапсырма түрі<select id="agenda-kind"><option value="">Барлығы</option>'+options+'</select></label><div class="week-grid">'+sections.join('')+'</div>'
}

export function report(records,profile,today,period,{esc,time,label,stat}){
 const start=new Date(Date.parse(today+'T12:00Z')-(period-1)*86400000).toISOString().slice(0,10)
 const counts={done:0,late:0,miss:0,wait:0,due:0}
 const series=new Map()
 for(const e of records){
   counts[stat(e)]++
   if(e.kind==='measure'&&e.done&&e.result){
     if(!series.has(e.title))series.set(e.title,[])
     series.get(e.title).push(e)
   }
 }
 function when(value){return new Date(Date.parse(value)+18000000).toISOString().slice(0,10)+' · '+time(value)}
 function table(headers,body){return '<div class="sheet-scroll"><table class="sheet"><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'}
 const measurements=[...series].map(([title,entries])=>{
   entries.sort((a,b)=>(b.measured_at||b.done).localeCompare(a.measured_at||a.done))
   return '<h3>'+esc(title)+'</h3>'+table(['Өлшенген уақыт','Белгіленген уақыт','Нәтиже'],entries.map(e=>'<tr tabindex="-1" id="reading-'+esc(e.id)+'"><td>'+(e.measured_at?when(e.measured_at):'—')+'</td><td>'+when(e.done)+'</td><td><strong>'+esc(e.result)+'</strong></td></tr>').join(''))
 }).join('')
 const journal=[...records].reverse().map(e=>'<tr><td>'+esc(e.day)+' · '+time(e.due)+'</td><td>'+esc(e.title)+'</td><td>'+label[stat(e)]+'</td><td>'+(e.done?when(e.done):'—')+'</td></tr>').join('')
 return '<article class="report"><div class="report-head"><div class="date">QAMQOR · КҮТІМ КҮНДЕЛІГІ</div><h2>'+esc(profile)+'</h2><p>'+start+' — '+today+' · Қазақстан уақыты</p><p>Белгіленген үлесі · '+(counts.done+counts.late)+'/'+(records.length-counts.wait)+' (уақыты келмегені · '+counts.wait+')</p></div><div class="metrics">'+Object.entries(counts).map(([key,n])=>'<div><strong>'+n+'</strong><span>'+label[key]+'</span></div>').join('')+'</div><section><h2>Өлшеулер динамикасы</h2>'+pressureGraph(records,esc,when)+(measurements||'<p>Осы кезеңде өлшеу нәтижелері жазылмаған.</p>')+'</section><section><h2>Тапсырмалар журналы</h2>'+(journal?table(['Жоспарланған уақыт','Тапсырма','Күйі','Белгіленген уақыт'],journal):'<p>Осы кезеңде тапсырма жоқ.</p>')+'</section></article>'
}
