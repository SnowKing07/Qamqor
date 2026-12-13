export const metrics={pressure:['Қан қысымы','мм сын. бағ.'],pulse:['Пульс','соғ/мин'],temperature:['Температура','°C'],weight:['Салмақ','кг'],glucose:['Қандағы глюкоза','ммоль/л']}
export function options(selected){
 return Object.entries(metrics).map(([key,[title]])=>'<option value="'+key+'" '+(key===selected?'selected':'')+'>'+title+'</option>').join('')
}
export function measurementForm(e,esc){
 const kind=e.metric||(e.result?'text':'pressure')
 const at=new Date((e.measured_at?Date.parse(e.measured_at):Date.now())+18000000).toISOString().slice(0,16)
 return '<details class="reading"><summary>Нәтижені енгізу</summary><form class="measure" data-id="'+esc(e.id)+'"><label>Көрсеткіш<select name="metric">'+options(kind)+'<option value="text" '+(kind==='text'?'selected':'')+'>Мәтіндік нәтиже</option></select></label>'+fields(kind,e,at,esc)+'<button>Нәтижені сақтау және белгілеу</button></form></details>'
}
export function fields(kind,e,at,esc){
 if(kind==='text')return '<div class="reading-fields"><label>Нәтиже<input required name="result" maxlength="80" value="'+esc(e.result)+'"></label></div>'
 const pressure=kind==='pressure',unit=metrics[kind][1]
 function input(name,title,step){return '<label>'+title+' ('+unit+')<input type="number" name="'+name+'" step="'+step+'" placeholder="'+(name==='second_value'?'80':pressure?'120':'')+'" min="0" required value="'+esc(e[name])+'"></label>'}
 return '<div class="reading-fields">'+input('reading',pressure?'Жоғарғы қысым':'Мәні',pressure?'1':'any')+(pressure?input('second_value','Төменгі қысым','1'):'')+'<label>Өлшенген уақыт (UTC+5)<input required name="measured_at" type="datetime-local" value="'+esc(at)+'"></label></div>'
}
export function pressureGraph(entries,esc,when){
 const rows=entries.filter(e=>e.metric==='pressure').sort((a,b)=>a.measured_at.localeCompare(b.measured_at))
 if(!rows.length)return ''
 const lo=Math.min(...rows.map(e=>e.second_value)), hi=Math.max(...rows.map(e=>e.reading))
 const first=Date.parse(rows[0].measured_at), last=Date.parse(rows.at(-1).measured_at)
 const x=e=>first===last?300:42+520*(Date.parse(e.measured_at)-first)/(last-first)
 const y=v=>150-130*(v-lo)/Math.max(1,hi-lo)
 const curves=[['reading','#12645f','Жоғарғы'],['second_value','#913f65','Төменгі']].map(([key,color,title])=>{
 const line=rows.map(e=>x(e)+','+y(e[key])).join(' ')
 const points=rows.map(e=>'<a href="#reading-'+esc(e.id)+'" aria-label="'+esc(title+' '+e[key]+', '+when(e.measured_at))+'"><title>'+esc(when(e.measured_at)+' · '+e.result)+'</title><circle cx="'+x(e)+'" cy="'+y(e[key])+'" r="6" fill="'+color+'"/></a>').join('')
 return '<polyline fill="none" stroke="'+color+'" stroke-width="3" '+(key==='second_value'?'stroke-dasharray="7 4"':'')+' points="'+line+'"/>'+points
 }).join('')
 return '<figure class="pressure-plot"><figcaption><strong>Қан қысымы · мм сын. бағ.</strong><br>Тұтас сызық — жоғарғы, үзік сызық — төменгі қысым</figcaption><svg viewBox="0 0 600 175" aria-label="Қан қысымының өзгеруі"><text x="2" y="24">'+hi+'</text><text x="2" y="155">'+lo+'</text>'+curves+'</svg><small>'+esc(when(rows[0].measured_at))+' — '+esc(when(rows.at(-1).measured_at))+'</small></figure>'
}