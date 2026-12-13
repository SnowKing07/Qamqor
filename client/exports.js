import {localize} from './locale.js'
export function csv(records,{label,stat,time}){
 function cell(value){
   let text=String(value??'')
   if(/^\s*[=+@-]/.test(text))text="'"+text
   return '"'+text.replaceAll('"','""')+'"'
 }
 function stamp(s){return new Date(Date.parse(s)+18000000).toISOString().slice(0,10)+' '+time(s)}
 const lines=[['Күні','Тапсырма','Күйі','Жоспар (UTC+5)','Белгі (UTC+5)','Нәтиже','Өлшенген уақыт (UTC+5)','Мәні','Екінші мән','Бірлік'].map(localize)]
 for(const e of records)lines.push([e.day,e.title,localize(label[stat(e)]),stamp(e.due),e.done?stamp(e.done):'',e.result,e.measured_at?stamp(e.measured_at):'',e.reading,e.second_value,e.unit])
 return lines.map(line=>line.map(cell).join(';')).join('\r\n')
}
