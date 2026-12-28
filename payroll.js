/* APP Conductor Noriega V5.6.6 - módulo de incentivos y cierre mensual */
(()=>{
 const $=id=>document.getElementById(id),fmt=n=>Number(n||0).toLocaleString('es-ES',{maximumFractionDigits:2}),iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const ROUTES=[['Ferry Bilbao–Portsmouth',850],['Ferry Santander–Portsmouth',860],['Ferry Caen–Portsmouth',185],['Ferry Calais–Dover',50],['Ferry Dover–Calais',50],['Ferry Barcelona–Civitavecchia',1269],['Ferry Civitavecchia–Barcelona',1269],['Ferry Brindisi–Igumenitsa',265],['Ferry Igumenitsa–Brindisi',265],['Tren Calais–Folkestone',50],['Tren Folkestone–Calais',50]];
 const MONEY=[['Viaje a UK',100],['Viaje a Balcanes',150],['Viaje a Polonia',100],['Fin de semana fuera',50],['Festivo fuera',50],['Navidad',300],['Fin de Año',300],['Descarga con transpaleta',50],['Descargas múltiples',8]];
 const defaults={baseSalary:1100,kmRate:.14,whatsAppName:'',whatsAppNumber:'',email:'',manualWeekends:[],manualItems:[],rates:[],archives:[],moneyRates:{}};
 const P=()=>{state.payroll=Object.assign({},defaults,state.payroll||{});state.payroll.archives=Array.isArray(state.payroll.archives)?state.payroll.archives:[];state.payroll.moneyRates=Object.assign({},Object.fromEntries(MONEY.map(x=>[x[0],x[1]])),state.payroll.moneyRates||{});if(!state.payroll.moneyDefaultsV569Migrated){['Navidad','Fin de Año'].forEach(k=>{if(Number(state.payroll.moneyRates[k])===350)state.payroll.moneyRates[k]=300});state.payroll.moneyDefaultsV569Migrated=true;}return state.payroll};
 const period=(date=new Date())=>{const day=26,d=new Date(date.getFullYear(),date.getMonth(),date.getDate());let s,e;if(d.getDate()>=day){s=new Date(d.getFullYear(),d.getMonth(),day);e=new Date(d.getFullYear(),d.getMonth()+1,day-1,23,59,59,999)}else{s=new Date(d.getFullYear(),d.getMonth()-1,day);e=new Date(d.getFullYear(),d.getMonth(),day-1,23,59,59,999)}return {start:s,end:e,key:iso(s),label:e.toLocaleDateString('es-ES',{month:'long',year:'numeric'})}};
 const inPeriod=(v,p)=>{if(!v)return false;const day=String(v).slice(0,10);return day>=iso(p.start)&&day<=iso(p.end)};
 const archives=()=>P().archives;
 const archived=p=>archives().some(x=>x.periodKey===p.key);
 const previousPeriod=p=>period(new Date(p.start.getFullYear(),p.start.getMonth(),p.start.getDate()-1));
 const daysFromStart=(date,p)=>Math.floor((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(p.start.getFullYear(),p.start.getMonth(),p.start.getDate()))/86400000);
 let generatedPeriodKey='';
 function archivePeriod(p,reportText,source='automatico'){
   const existing=archives().find(x=>x.periodKey===p.key);
   if(existing)return existing;
   const t=totals(p),rates=ratesForPeriod(p),text=reportText||report('wa',p);
   const item={periodKey:p.key,label:p.label,start:iso(p.start),end:iso(p.end),savedAt:new Date().toISOString(),source,totals:{truck:t.truck,ferry:t.ferry,totalKm:t.totalKm,money:t.money,weekend:t.weekend,weekends:t.weekends,baseSalary:rates.baseSalary,kmRate:rates.kmRate,salaryEstimate:rates.baseSalary+t.totalKm*rates.kmRate+t.money},reportText:text};
   P().archives.push(item);saveState();return item;
 }
 function displayPeriod(){
   const today=new Date(),current=period(today),previous=previousPeriod(current),elapsed=daysFromStart(today,current);
   if(elapsed<3&&!archived(previous))return previous;
   if(elapsed>=3&&!archived(previous))archivePeriod(previous,null,'automatico');
   return current;
 }
 function isGracePeriod(p){
   const today=new Date(),current=period(today),previous=previousPeriod(current);
   return daysFromStart(today,current)<3&&p.key===previous.key&&!archived(previous);
 }
 const pairs=p=>{let a=[],d=new Date(p.start);if(d.getDay()===0)d.setDate(d.getDate()-1);while(d<=p.end){if(d.getDay()===6){const sat=new Date(d),sun=new Date(d);sun.setDate(sun.getDate()+1);const ds=[sat,sun].filter(x=>x>=p.start&&x<=p.end);if(ds.length)a.push({key:iso(sat),dates:ds.map(iso),label:ds.map(x=>x.toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'})).join(' y ')});d.setDate(d.getDate()+7)}else d.setDate(d.getDate()+1)}return a};
 const weekendKeyFor=d0=>{const d=new Date(d0+'T12:00:00');if(d.getDay()===5)d.setDate(d.getDate()+1);else if(d.getDay()===0)d.setDate(d.getDate()-1);return d.getDay()===6?iso(d):null};
 function journeyDates(j){const start=new Date(j.startDate),end=j.status==='CLOSED'&&j.endDate?new Date(j.endDate):null;return Number.isFinite(start.getTime())&&end&&Number.isFinite(end.getTime())&&end>=start?{start,end}:null}
 function overlapsDay(j,day){const r=journeyDates(j);if(!r)return false;const a=new Date(day+'T00:00:00'),b=new Date(a);b.setDate(b.getDate()+1);return r.start<b&&r.end>a}
 function autoWeekendDetails(p){
   const journeys=(state.journeys||[]).map(j=>({j,r:journeyDates(j)})).filter(x=>x.r);
   const result=new Map();
   for(const w of pairs(p)){
     const sat=w.key,sunDate=new Date(sat+'T12:00:00');sunDate.setDate(sunDate.getDate()+1);const sun=iso(sunDate);
     const satWork=journeys.some(x=>overlapsDay(x.j,sat));
     const sunWork=journeys.some(x=>overlapsDay(x.j,sun));
     // El incentivo se mantiene como antes: no se exige descanso de 45 h.
     // Aquí solo distinguimos si se trabajó sábado, domingo o ambos.
     if(satWork&&sunWork){result.set(w.key,{dates:w.dates.slice(),full:true});continue;}
     if(satWork){result.set(w.key,{dates:w.dates.filter(d=>d===sat),full:false});continue;}
     if(sunWork){result.set(w.key,{dates:w.dates.filter(d=>d===sun),full:false});}
   }
   // Mantener los incentivos de fin de semana añadidos manualmente dentro de una jornada.
   const explicit=new Map();
   (state.journeys||[]).filter(j=>j.status==='CLOSED').forEach(j=>(j.payrollItems||[]).filter(x=>x.kind==='weekend'&&x.date&&inPeriod(x.date,p)).forEach(x=>{const key=weekendKeyFor(x.date);if(!key)return;const entry=explicit.get(key)||{dates:[],full:false};if(!entry.dates.includes(x.date))entry.dates.push(x.date);if(entry.dates.length>1)entry.full=true;explicit.set(key,entry)}));
   explicit.forEach((value,key)=>{if(!result.has(key))result.set(key,value)});
   return result;
 }
 const autoWeekends=p=>new Set(autoWeekendDetails(p).keys());
 let pending=[];
 function options(el,allowWeekend=false){if(!el)return;el.innerHTML='<option value="">Selecciona un concepto…</option>'+ROUTES.map((r,i)=>`<option value="r${i}">${r[0]} · ${r[1]} km</option>`).join('')+MONEY.map((m,i)=>(m[0]==='Fin de semana fuera'&&!allowWeekend)?'':`<option value="m${i}">${m[0]} · ${P().moneyRates[m[0]]} €</option>`).join('')}
 function makeItem(value,date,source,count=0){if(!value)return null;const i=Number(value.slice(1)),p=period(date?new Date(date+'T12:00:00'):new Date());if(value[0]==='r'){const r=ROUTES[i];return {id:uid('INC'),kind:'km',label:r[0],km:r[1],date:date||'',periodKey:p.key,source}}const m=MONEY[i];if(i===3)return {id:uid('INC'),kind:'weekend',label:m[0],amount:Number(P().moneyRates[m[0]]),date:date||'',periodKey:p.key,source};if(i===8){count=Math.floor(Number(count)||0);if(count<3){alert('El plus de descargas se aplica desde 3 descargas.');return null}return {id:uid('INC'),kind:'money',label:`${count} descargas`,amount:count*Number(P().moneyRates[m[0]]),date:date||'',periodKey:p.key,source}}return {id:uid('INC'),kind:'money',label:m[0],amount:Number(P().moneyRates[m[0]]),date:date||'',periodKey:p.key,source}};
 function showItems(el,items,remove){if(!el)return;el.innerHTML=items.map(x=>`<div class="payroll-item-row"><span>${x.label}${x.date?' · '+new Date(x.date+'T12:00:00').toLocaleDateString('es-ES'):''} — ${x.kind==='km'?x.km+' km':fmt(x.amount)+' €'}</span><button type="button" data-inc-remove="${x.id}">×</button></div>`).join('')||'<small class="note">Sin registros.</small>';el.querySelectorAll('[data-inc-remove]').forEach(b=>b.addEventListener('click',()=>remove(b.dataset.incRemove)))}
 function allPeriodJourneys(p){return (state.journeys||[]).filter(j=>j.status==='CLOSED'&&j.endDate&&inPeriod(j.endDate.slice(0,10),p))}
 function manualItems(p){return P().manualItems.filter(x=>x.date?inPeriod(x.date,p):x.periodKey===p.key)}
 function weekendCount(p){const s=autoWeekends(p);P().manualWeekends.filter(x=>x.periodKey===p.key&&x.selectedDates?.length).forEach(x=>s.add(x.weekendKey));return s.size}
 function renderWeekends(){const p=displayPeriod(),auto=autoWeekendDetails(p),saved=P().manualWeekends.filter(x=>x.periodKey===p.key);$('weekendSelectionList').innerHTML=pairs(p).map(w=>{const detected=auto.has(w.key),record=saved.find(x=>x.weekendKey===w.key),selected=detected?(auto.get(w.key)?.dates||[]):(record?.selectedDates||[]),kind=auto.get(w.key);const detectedLabel=kind?.full?'Fin de semana completo detectado':kind?.dates?.[0]?(new Date(kind.dates[0]+'T12:00:00').getDay()===6?'Sábado fuera detectado':'Domingo fuera detectado'):'Detectado por jornada registrada';return `<div class="weekend-pair"><strong>${w.label}</strong><small>${detected?detectedLabel:record?'Añadido manualmente':'Selecciona uno o ambos días'}</small><div>${w.dates.map(d=>`<label class="weekend-day"><input type="checkbox" data-weekend="${w.key}" value="${d}" ${detected?'disabled':''} ${selected.includes(d)?'checked':''}><span>${new Date(d+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'2-digit'})}</span></label>`).join('')}</div>${detected||record?'<b>50 €</b>':''}</div>`}).join('')||'<p>No hay fines de semana en este periodo.</p>';
 $('weekendSelectionList').querySelectorAll('[data-weekend]').forEach(el=>el.addEventListener('change',()=>{const key=el.dataset.weekend;let rec=P().manualWeekends.find(x=>x.periodKey===p.key&&x.weekendKey===key);if(!rec){rec={id:uid('WE'),periodKey:p.key,weekendKey:key,selectedDates:[]};P().manualWeekends.push(rec)}rec.selectedDates=[...$('weekendSelectionList').querySelectorAll(`[data-weekend="${key}"]:checked`)].map(x=>x.value);if(!rec.selectedDates.length)P().manualWeekends=P().manualWeekends.filter(x=>x.id!==rec.id);saveState();renderWeekends();renderSummary()}));}
 function totals(p){const js=allPeriodJourneys(p),manual=manualItems(p),journeyItems=js.flatMap(j=>j.payrollItems||[]),all=[...journeyItems,...manual],truck=js.reduce((n,j)=>n+Number(j.kmDay||0),0),ferry=all.filter(x=>x.kind==='km').reduce((n,x)=>n+Number(x.km||0),0),money=all.filter(x=>x.kind==='money').reduce((n,x)=>n+Number(x.amount||0),0),weekend=weekendCount(p)*Number(P().moneyRates['Fin de semana fuera']);return {js,all,truck,ferry,totalKm:truck+ferry,money:money+weekend,weekend,weekends:weekendCount(p)}}
 function renderSummary(){const p=displayPeriod(),t=totals(p),rates=ratesForPeriod(p);$('payrollPeriodTitle').textContent=`Periodo salarial · ${p.label}`;$('payrollPeriodRange').textContent=`${p.start.toLocaleDateString('es-ES')} – ${p.end.toLocaleDateString('es-ES')}`;$('payrollSummary').innerHTML=`<div><span>Kilómetros de camión</span><strong>${fmt(t.truck)} km</strong></div><div><span>Kilómetros Ferry / Tren</span><strong>${fmt(t.ferry)} km</strong></div><div><span>Total kilómetros remunerados</span><strong>${fmt(t.totalKm)} km</strong></div><div><span>Fines de semana fuera</span><strong>${t.weekends} × ${fmt(P().moneyRates['Fin de semana fuera'])} €</strong></div><div><span>Otros incentivos</span><strong>${fmt(t.money-t.weekend)} €</strong></div><div><span>Salario base</span><strong>${fmt(rates.baseSalary)} €</strong></div><div><span>Estimación base + km + incentivos</span><strong>${fmt(rates.baseSalary+t.totalKm*rates.kmRate+t.money)} €</strong></div>`}
 function rateEffectiveDate(value){if(!value)return '';const d=new Date(String(value).slice(0,10)+'T12:00:00');if(isNaN(d))return '';const day=d.getDate();return iso(new Date(d.getFullYear(),d.getMonth(),26));}
 function ratesForPeriod(p){
   const saved=(P().rates||[]).map(r=>({date:rateEffectiveDate(r.date),baseSalary:Number(r.baseSalary),kmRate:Number(r.kmRate)})).filter(r=>r.date).sort((a,b)=>a.date.localeCompare(b.date));
   if(!saved.length)return {baseSalary:Number(P().baseSalary)||0,kmRate:Number(P().kmRate)||0};
   const eligible=saved.filter(r=>r.date<=iso(p.start));
   if(eligible.length){const r=eligible[eligible.length-1];return {baseSalary:Number.isFinite(r.baseSalary)?r.baseSalary:1100,kmRate:Number.isFinite(r.kmRate)?r.kmRate:.14};}
   return {baseSalary:1100,kmRate:.14};
 }
 function salaryHistoryPeriods(){
   const starts=[],addStart=value=>{if(!value)return;const d=new Date(String(value).length===10?value+'T12:00:00':value);if(!isNaN(d))starts.push(period(d).start)};
   (state.journeys||[]).filter(j=>j.status==='CLOSED'&&j.endDate).forEach(j=>addStart(j.endDate));
   (P().manualItems||[]).forEach(x=>addStart(x.date||x.periodKey));
   (P().manualWeekends||[]).forEach(x=>addStart(x.periodKey));
   archives().forEach(x=>addStart(x.periodKey));
   starts.push(period(new Date()).start);
   const first=new Date(Math.min(...starts.map(d=>d.getTime()))),last=period(new Date()).start,rows=[];
   let cursor=new Date(first.getFullYear(),first.getMonth(),26);
   for(let i=0;i<120&&cursor<=last;i++){
     const p=period(cursor);rows.push(p);cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,26);
   }
   return rows.reverse();
 }
 function salaryForPeriod(p){
   const archivedRow=archives().find(x=>x.periodKey===p.key),rates=ratesForPeriod(p);
   if(archivedRow&&archivedRow.totals){const t=archivedRow.totals,base=Number(t.baseSalary??rates.baseSalary)||0,kmRate=Number(t.kmRate??rates.kmRate)||0,totalKm=Number(t.totalKm)||0,money=Number(t.money)||0;return {base,kmRate,totalKm,money,total:Number(t.salaryEstimate??(base+totalKm*kmRate+money)),archived:true};}
   const t=totals(p),base=rates.baseSalary,kmRate=rates.kmRate;
   return {base,kmRate,totalKm:t.totalKm,money:t.money,total:base+t.totalKm*kmRate+t.money,archived:false};
 }
 function renderSalaryHistory(){
   const list=$('salaryHistoryList');if(!list)return;
   const periods=salaryHistoryPeriods(),groups=new Map();
   periods.forEach(p=>{const row=salaryForPeriod(p),year=p.end.getFullYear();if(!groups.has(year))groups.set(year,[]);groups.get(year).push({p,...row})});
   const html=[...groups.entries()].sort((a,b)=>b[0]-a[0]).map(([year,rows])=>{
     const annual=rows.reduce((sum,x)=>sum+x.total,0),months=rows.map(x=>`<div class="consumption-month-row"><strong>${x.p.label}</strong><span>${fmt(x.total)} €</span><small>${x.p.start.toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'})} – ${x.p.end.toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit',year:'numeric'})} · Base ${fmt(x.base)} € + ${fmt(x.totalKm)} km × ${fmt(x.kmRate)} € + incentivos ${fmt(x.money)} €${x.archived?' · Archivado':' · Estimación'}</small></div>`).join('');
     return `<details class="history-year" ${year===new Date().getFullYear()?'open':''}><summary><span>▼ ${year}</span><b>${fmt(annual)} €</b></summary><div class="consumption-year-body">${months}</div></details>`;
   }).join('');
   list.innerHTML=html||'<div class="settings-card">Todavía no hay periodos salariales para mostrar.</div>';
 }
 $('salaryHistoryBtn')?.addEventListener('click',()=>{renderSalaryHistory();show('salaryHistoryScreen')});
 $('salaryHistoryBack')?.addEventListener('click',()=>show('statsScreen'));
 function weekendLines(p){const auto=autoWeekendDetails(p),manual=P().manualWeekends.filter(x=>x.periodKey===p.key&&x.selectedDates?.length),keys=new Set([...auto.keys(),...manual.map(x=>x.weekendKey)]);return [...keys].sort().map(key=>{const detected=auto.get(key),m=manual.find(x=>x.weekendKey===key),dates=detected?.dates||(m?.selectedDates?.length?m.selectedDates:(pairs(p).find(x=>x.key===key)?.dates||[]));const label=dates.map(d=>new Date(d+'T12:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'})).join(' y ');const full=detected?detected.full:dates.length>1;const dayName=dates[0]&&new Date(dates[0]+'T12:00:00').getDay()===6?'Sábado fuera':'Domingo fuera';const title=full?'Fin de semana fuera':dayName;return `${title} (${label}): ${fmt(P().moneyRates['Fin de semana fuera'])} €`})}
 function report(channel,p=displayPeriod()){const t=totals(p),lines=[channel==='wa'&&P().whatsAppName?`Buenos días ${P().whatsAppName}!`:'Buenos días!','','Según mis cálculos tengo:',`${fmt(t.totalKm)} km${t.ferry?` (incluidos ${fmt(t.ferry)} km de Ferry o Tren)`:''}`];const routeRows=t.all.filter(x=>x.kind==='km');routeRows.filter(x=>x.source==='journey').forEach(x=>lines.push(`${x.label} (${x.date}): ${fmt(x.km)} km`));const grouped={};routeRows.filter(x=>x.source!=='journey').forEach(x=>{grouped[x.label]=grouped[x.label]||{n:0,km:0};grouped[x.label].n++;grouped[x.label].km+=Number(x.km)});Object.entries(grouped).forEach(([k,v])=>lines.push(`${k}: ${v.n} trayecto(s), ${fmt(v.km)} km`));lines.push(...weekendLines(p));t.all.filter(x=>x.kind==='money').forEach(x=>lines.push(`${x.label}${x.date?` (${new Date(x.date+'T12:00:00').toLocaleDateString('es-ES')})`:''}: ${fmt(x.amount)} €`));lines.push('','Creo que es todo.','','Un saludo!');return lines.join('\n')}
 function open(){displayPeriod();renderSummary();renderWeekends();renderManualList();$('payrollReportText').value='';generatedPeriodKey='';show('monthlyCloseScreen')}
 function renderRateEditor(){const el=$('payrollRateEditor');if(!el)return;el.innerHTML=MONEY.map((m,i)=>`<label class="payroll-rate-row">${m[0]}<input type="number" min="0" step="0.01" data-rate-index="${i}" value="${P().moneyRates[m[0]]}"></label>`).join('')}
 renderRateEditor();if($('generatePayrollReportBtn'))$('generatePayrollReportBtn').textContent='Generar informe';const emailShareButton=$('sharePayrollEmail');if(emailShareButton){emailShareButton.classList.add('share-btn','share-email');const emailLabel=emailShareButton.querySelector('span');if(emailLabel)emailLabel.textContent='Enviar por e-mail';}
 function renderManualList(){const p=displayPeriod(),items=manualItems(p);showItems($('manualPayrollItems'),items,id=>{P().manualItems=P().manualItems.filter(x=>x.id!==id);saveState();renderManualList();renderSummary()})}
 $('monthlyCloseBtn')?.addEventListener('click',open);$('chooseWeekendsBtn')?.addEventListener('click',()=>{const d=$('weekendPickerDialog');if(d&&!d.open)d.showModal()});$('closeWeekendPicker')?.addEventListener('click',()=>$('weekendPickerDialog').close());
 options($('finishPayrollSelect'),true);options($('manualPayrollSelect'),false);
 const toggleCount=(sel,inp)=>{if(!sel||!inp)return;const on=sel.value==='m8',w=inp.closest('label')||inp;w.style.display=on?'':'none';if(!on)inp.value=''};
 [['finishPayrollSelect','finishPayrollCount','addFinishPayrollItem','finishForm'],['manualPayrollSelect','manualPayrollCount','addManualPayrollItem',null]].forEach(([s,c,ad,f])=>{const S=$(s),C=$(c),upd=()=>toggleCount(S,C);S?.addEventListener('change',upd);$(ad)?.addEventListener('click',()=>setTimeout(upd,0));if(f)$(f)?.addEventListener('reset',()=>setTimeout(upd,0));upd()});
 $('finishBtn')?.addEventListener('click',()=>{pending=[];showItems($('finishPayrollItems'),pending,id=>{pending=pending.filter(x=>x.id!==id);showItems($('finishPayrollItems'),pending,()=>{})})});
 $('addFinishPayrollItem')?.addEventListener('click',()=>{const x=makeItem($('finishPayrollSelect').value,$('finishDate').value.slice(0,10),'journey',$('finishPayrollCount').value);if(x){pending.push(x);showItems($('finishPayrollItems'),pending,id=>{pending=pending.filter(z=>z.id!==id);showItems($('finishPayrollItems'),pending,()=>{})});$('finishPayrollSelect').value='';$('finishPayrollCount').value=''}});
 $('finishForm')?.addEventListener('submit',()=>{const j=state.journeys.find(x=>x.status==='OPEN');if(j&&pending.length)j.payrollItems=pending.map(x=>({...x,date:$('finishDate').value.slice(0,10),source:'journey'}));},true);
 $('addManualPayrollItem')?.addEventListener('click',()=>{const x=makeItem($('manualPayrollSelect').value,$('manualPayrollDate').value,'manual',$('manualPayrollCount').value);if(!x)return;P().manualItems.push(x);saveState();$('manualPayrollSelect').value='';$('manualPayrollDate').value='';$('manualPayrollCount').value='';renderManualList();renderSummary()});
 $('generatePayrollReportBtn')?.addEventListener('click',()=>{
   const p=displayPeriod(),text=report('wa',p);$('payrollReportText').value=text;generatedPeriodKey=p.key;
   if(isGracePeriod(p)){archivePeriod(p,text,'manual');renderSummary();renderWeekends();renderManualList();}
 });
 $('sharePayrollWhatsApp')?.addEventListener('click',()=>{const text=$('payrollReportText').value.trim();if(!text)return alert('Primero genera el informe.');if(!confirm('¿Confirmas que quieres compartir este informe por WhatsApp?'))return;if(generatedPeriodKey){const a=archives().find(x=>x.periodKey===generatedPeriodKey);if(a){a.reportText=text;a.sharedAt=new Date().toISOString();saveState()}}const n=String(P().whatsAppNumber||'').replace(/\D/g,'');window.open(`https://wa.me/${n}?text=${encodeURIComponent(text)}`,'_blank','noopener')});
 $('sharePayrollEmail')?.addEventListener('click',()=>{const text=$('payrollReportText').value.trim();if(!text)return alert('Primero genera el informe.');if(!confirm('¿Confirmas que quieres preparar este correo?'))return;let label=period().label;if(generatedPeriodKey){const a=archives().find(x=>x.periodKey===generatedPeriodKey);if(a){a.reportText=text;a.sharedAt=new Date().toISOString();label=a.label;saveState()}}location.href=`mailto:${encodeURIComponent(P().email||'')}?subject=${encodeURIComponent('Cierre mensual '+label)}&body=${encodeURIComponent(text)}`});
 const payrollFields=()=>[$('payrollBaseSalary'),$('payrollKmRate'),$('payrollWhatsAppName'),$('payrollWhatsAppNumber'),$('payrollEmail'),...$('payrollRateEditor').querySelectorAll('[data-rate-index]')];
 function setPayrollEditMode(active){payrollFields().forEach(el=>{if(active)el.removeAttribute('readonly');else el.setAttribute('readonly','readonly')});$('modifyPayrollSettings').disabled=active;$('modifyPayrollSettings').textContent=active?'Edición activa':'Modificar'}
 function loadPayrollSettings(){const p=P();$('payrollBaseSalary').value=p.baseSalary;$('payrollKmRate').value=p.kmRate;$('payrollWhatsAppName').value=p.whatsAppName;$('payrollWhatsAppNumber').value=p.whatsAppNumber;$('payrollEmail').value=p.email;renderRateEditor();setPayrollEditMode(false)}
 $('openPayrollSettingsBtn')?.addEventListener('click',()=>{loadPayrollSettings();show('payrollSettingsScreen')});
 $('modifyPayrollSettings')?.addEventListener('click',()=>setPayrollEditMode(true));
 $('payrollSettingsBack')?.addEventListener('click',()=>show('settingsScreen'));
 $('payrollSettingsBackTop')?.addEventListener('click',()=>show('settingsScreen'));
 $('savePayrollSettings')?.addEventListener('click',()=>{const p=P();p.baseSalary=Math.max(0,Number($('payrollBaseSalary').value)||0);p.kmRate=Math.max(0,Number($('payrollKmRate').value)||0);p.whatsAppName=$('payrollWhatsAppName').value.trim();p.whatsAppNumber=$('payrollWhatsAppNumber').value.trim();p.email=$('payrollEmail').value.trim();$('payrollRateEditor').querySelectorAll('[data-rate-index]').forEach(el=>{const item=MONEY[Number(el.dataset.rateIndex)];p.moneyRates[item[0]]=Math.max(0,Number(el.value)||0)});const today=new Date(),effectiveStart=new Date(today.getFullYear(),today.getMonth(),26);const effectiveDate=iso(effectiveStart);p.rates=p.rates.filter(r=>rateEffectiveDate(r.date)!==effectiveDate);p.rates.push({date:effectiveDate,baseSalary:p.baseSalary,kmRate:p.kmRate});saveState();setPayrollEditMode(false);toast('Configuración salarial guardada')});
 const originalTach=renderTach;renderTach=function(){originalTach();tachColors()};
 function tachColors(){const weekly=Math.max(0,3360-calcWeekTotal(weekStart(new Date()))),bi=Math.max(0,5400-biweeklyTotal()),left=Math.min(weekly,bi),level=left<270?'red':left<540?'yellow':'white';const b=$('tachBtn'),c=document.querySelector('.tach-available-card');[b,c].forEach(el=>{if(!el)return;el.classList.remove('tach-alert-yellow','tach-alert-red');if(level==='yellow')el.classList.add('tach-alert-yellow');if(level==='red')el.classList.add('tach-alert-red')})}
 setInterval(()=>{try{tachColors()}catch(e){}},15000);
 P();displayPeriod();
})();
