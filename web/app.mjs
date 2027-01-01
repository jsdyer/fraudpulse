import {createRace} from './race.mjs';
import {readSnapshot} from './compact.mjs';
import {bills,notesFor,seriesFor} from './bank-model.mjs'
const bankSource='https://www.bankofcanada.ca/rates/banking-and-financial-statistics/statistics-on-the-counterfeiting-of-canadian-bank-notes-formerly-b4/'
import {DEFAULTS,VIEWS,summaryRows,historicalCategoryState,summaryExport,stateFromSearch,searchFromState,cafcSummary,decodedCafcRows,policeSeries,businessSeries,threatRecords,csv,unique,completePeriods,completeWeekComparison,monthlySeasonality} from './model.mjs?v=notes1';
const $=selector=>document.querySelector(selector);
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
const svgEl=(tag,attrs={},text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))node.setAttribute(k,v);if(text!==undefined)node.textContent=text;return node;};
const nf=new Intl.NumberFormat('en-CA',{maximumFractionDigits:0});
const money=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0});
const compact=new Intl.NumberFormat('en-CA',{notation:'compact',maximumFractionDigits:1});
const fnum=v=>v===null||v===undefined?'Not available':nf.format(v);
const fmoney=v=>v===null||v===undefined?'Not available':money.format(v);
const prettyDate=v=>v?new Date(v.slice(0,10)+'T12:00:00Z').toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'Not supplied';
const measureFormat=(v,unit)=>v===null?'Not published':unit==='Percent'?`${Number(v).toLocaleString('en-CA',{maximumFractionDigits:1})}%`:unit==='Dollars'?fmoney(v):Number(v).toLocaleString('en-CA',{maximumFractionDigits:2});
let state=stateFromSearch(location.search),manifest=null,cache={},exportRows=[],renderSequence=0,threatPage=0;
const titles={counterfeit:['BANK OF CANADA · ANNUAL DATA','Counterfeit bills.','Which ones surfaced?','Explore detections by denomination and design. Police can seize counterfeit bills before anyone spends them. Those seizures have their own count.'],summaries:['NEWER NATIONAL PUBLICATIONS','Latest publications.','A broader picture.','Explore newer CAFC totals and selected fraud categories, with links to the older detailed records. Each publication keeps its own reporting period and definitions.'],fraud:['THE FRAUD REPORTING LANDSCAPE','Follow the money.','Understand the patterns.','Explore fraud reports, reported losses and the methods behind them. Built from public Canadian data.'],police:['THE POLICE-REPORTED PICTURE','Cybercrime,','on the record.','Explore police-reported incidents by geography and violation. Annual and preliminary quarterly series remain separate.'],business:['CYBER SECURITY IN BUSINESS','The business impact.','Beyond the incident.','Explore the Canadian Survey of Cyber Security and Cybercrime, including incidents, reporting, prevention and recovery.'],threats:['GLOBAL THREAT CONTEXT','Known exploits.','Real-world exposure.','Search vulnerabilities confirmed as exploited in the wild. Global technical context from CISA, separate from Canadian crime statistics.'],sources:['PUBLIC DATA, IN PLAIN SIGHT','Know the source.','See the gaps.','Check coverage, publication dates, refresh history and limitations. Every chart should have a traceable starting point.']};
function link(text,url){const a=el('a',text);if(/^https:\/\//.test(url)){a.href=url;a.target='_blank';a.rel='noopener noreferrer';}return a;}
function panel(title,subtitle,tag){const section=el('section',undefined,'panel');const header=el('div',undefined,'panel-header'),left=el('div');left.append(el('h2',title));if(subtitle)left.append(el('p',subtitle,'panel-subtitle'));header.append(left);if(tag)header.append(el('span',tag,'panel-tag'));section.append(header);return section;}
function note(text,warning=false){return el('p',text,warning?'notice warning':'note');}
function addMetric(container,label,value,detail,{accent=false,textual=false}={}){const card=el('div',undefined,'metric'+(accent?' accent':''));card.append(el('div',label,'metric-label'),el('div',value,'metric-value'+(textual?' textual':'')),el('p',detail,'metric-detail'));container.append(card);}
function metrics(){const n=el('section',undefined,'metrics');n.setAttribute('aria-label','Summary statistics');$('#dashboard').append(n);return n;}
function filterSelect(key,label,values,{all=false,wide=false,fallback}={}){
  const wrapper=el('div',undefined,'filter'+(wide?' wide':'')),l=el('label',label),select=el('select');l.htmlFor=key;select.id=key;select.name=key;
  const entries=values.map(v=>Array.isArray(v)?v:[v,v]);if(all)entries.unshift(['',typeof all==='string'?all:'All']);
  if(!entries.some(([v])=>v===state[key]))state[key]=fallback&&entries.some(([v])=>v===fallback)?fallback:(entries[0]?.[0]??'');
  for(const [value,text]of entries){const o=el('option',text);o.value=value;select.append(o);}select.value=state[key];
  select.addEventListener('change',()=>{state[key]=select.value;threatPage=0;render();});wrapper.append(l,select);$('#filters').append(wrapper);return select;
}
function dateFilter(key,label,min,max){const wrapper=el('div',undefined,'filter'),l=el('label',label),input=el('input');l.htmlFor=key;input.id=key;input.type='date';input.min=min;input.max=max;input.value=state[key]|| (key==='start'?min:max);input.addEventListener('change',()=>{state[key]=input.value;render();});wrapper.append(l,input);$('#filters').append(wrapper);}
function searchFilter(key,label,placeholder){const wrapper=el('div',undefined,'filter wide'),l=el('label',label),input=el('input');l.htmlFor=key;input.id=key;input.type='search';input.value=state[key];input.placeholder=placeholder;let timer;input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{state[key]=input.value;threatPage=0;render().then(()=>{const field=$('#'+key);field?.focus();field?.setSelectionRange(input.value.length,input.value.length);});},220);});wrapper.append(l,input);$('#filters').append(wrapper);}
function resetButton(){const b=el('button','Reset filters','reset');b.type='button';b.addEventListener('click',()=>{state={...DEFAULTS,view:state.view};threatPage=0;render();});$('#filters').append(b);}
function coverage(sources,extra=''){const box=$('#coverage');box.replaceChildren();box.hidden=false;for(const s of sources.filter(Boolean)){const span=el('span');span.append(el('strong',`${s.publisher||s.title}: `),document.createTextNode(s.coverageStart&&s.coverageEnd?`${s.coverageStart} – ${s.coverageEnd}`:s.coverageEnd||s.publishedAt||'Published source'));box.append(span);}if(extra)box.append(el('span',extra,'coverage-note'));}
function getSource(id){return manifest.sources.find(s=>s.id===id);}
function table(headers,rows,{numeric=[]}={}){const wrap=el('div',undefined,'table-wrap'),t=el('table'),head=el('thead'),tr=el('tr');headers.forEach((h,i)=>{const th=el('th',h,numeric.includes(i)?'num':undefined);th.scope='col';tr.append(th);});head.append(tr);t.append(head);const body=el('tbody');for(const row of rows){const tr=el('tr');row.forEach((value,i)=>{const td=el('td',undefined,numeric.includes(i)?'num':undefined);td.append(value instanceof Node?value:document.createTextNode(String(value??'')));tr.append(td);});body.append(tr);}t.append(body);wrap.append(t);if(!rows.length)wrap.append(el('p','No published records match these filters.','empty'));return wrap;}
function dataDisclosure(headers,rows,numeric=[]){const details=el('details'),summary=el('summary',`View chart data (${fnum(rows.length)} ${rows.length===1?'row':'rows'})`);details.append(summary,table(headers,rows,{numeric}));return details;}
function chart(container,points,{metric='value',unit='',label='Value',color='#3d9263',bars=false}={}){
  const usable=points.filter(p=>p[metric]!==null&&Number.isFinite(p[metric]));if(!usable.length){container.append(el('p','No published values for this selection. Missing or suppressed values are not zero.','empty'));return;}
  const width=960,height=260,left=65,right=16,top=17,bottom=39,plotW=width-left-right,plotH=height-top-bottom;const max=Math.max(...usable.map(p=>p[metric]),1)*1.08;const svg=svgEl('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':`${label} over ${points.length} periods; exact values follow in the chart data table.`});
  const x=i=>left+ (points.length<2?plotW/2:i*plotW/(points.length-1));const y=v=>top+plotH-v/max*plotH;
  const valueText=v=>unit==='Dollars'?'$'+compact.format(v):unit==='Percent'?compact.format(v)+'%':compact.format(v);
  for(let i=0;i<5;i++){const val=max*i/4,yy=y(val);svg.append(svgEl('line',{x1:left,y1:yy,x2:width-right,y2:yy,class:'gridline'}),svgEl('text',{x:left-12,y:yy+4,'text-anchor':'end'},valueText(val)));}
  let path='',area='',lastWasNull=true;
  points.forEach((p,i)=>{if(p[metric]===null||!Number.isFinite(p[metric])){lastWasNull=true;return;}path+=`${lastWasNull?'M':'L'}${x(i).toFixed(2)},${y(p[metric]).toFixed(2)} `;lastWasNull=false;});
  if(!bars&&points.every(p=>p[metric]!==null)){area=`M${x(0)},${y(0)} ${path.replace(/^M/,'L')} L${x(points.length-1)},${y(0)} Z`;svg.append(svgEl('path',{d:area,fill:color,'fill-opacity':'.08'}));}
  if(bars){points.forEach((p,i)=>{if(p[metric]===null)return;const bw=Math.min(45,plotW/points.length*.65);const rect=svgEl('rect',{x:x(i)-bw/2,y:y(p[metric]),width:bw,height:y(0)-y(p[metric]),rx:2,fill:color});rect.append(svgEl('title',{},`${p.key}: ${measureFormat(p[metric],unit)}`));svg.append(rect);});}else{svg.append(svgEl('path',{d:path,fill:'none',stroke:color,'stroke-width':2.3,'stroke-linejoin':'round'}));if(points.length<90)points.forEach((p,i)=>{if(p[metric]===null)return;const c=svgEl('circle',{cx:x(i),cy:y(p[metric]),r:3,fill:color});c.append(svgEl('title',{},`${p.key}: ${measureFormat(p[metric],unit)}`));svg.append(c);});}
  const tickCount=Math.min(points.length,7);for(let i=0;i<tickCount;i++){const index=Math.round(i*(points.length-1)/Math.max(1,tickCount-1));svg.append(svgEl('text',{x:x(index),y:height-9,'text-anchor':i===0?'start':i===tickCount-1?'end':'middle'},points[index].key));}
  const wrap=el('div',undefined,'chart');wrap.append(svg);container.append(wrap);
}
function ranking(title,subtitle,rows,metric,{limit=8}={}){const p=panel(title,subtitle,'RANKED');const top=rows.slice(0,limit),max=top[0]?.[metric]||1;const format=metric==='loss'?fmoney:fnum;p.append(table(['Category',metric==='loss'?'Loss (CAD)':metric==='victims'?'Victims':'Records','Relative'],top.map(r=>{const bar=el('div',undefined,'bar-track'),fill=el('div',undefined,'bar-fill');fill.style.width=`${Math.max(0,r[metric]/max*100)}%`;bar.append(fill);return[r.key||'Not specified',format(r[metric]),bar];}),{numeric:[1]}));if(rows.length>limit)p.append(dataDisclosure(['Category','Report records','Victims','Loss (CAD)'],rows.map(r=>[r.key,fnum(r.reports),fnum(r.victims),fmoney(r.loss)]),[1,2,3]));return p;}
function heatmap(summary,start,end){const year=(state.end||end||'').slice(0,4);if(!/^\d{4}$/.test(year))return;const p=panel(`Reporting calendar · ${year}`,'Daily report-record volume for this selection. Hover a square for the exact count.','DAILY');const map=new Map(summary.daily.map(d=>[d.key,d.reports]));const max=Math.max(...[...map].filter(([d])=>d.startsWith(year)).map(([,v])=>v),1);const scroll=el('div',undefined,'heatmap-scroll'),labels=el('div',undefined,'heatmap-labels');for(const m of ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'])labels.append(el('span',m));const grid=el('div',undefined,'heatmap');grid.setAttribute('role','img');grid.setAttribute('aria-label',`Calendar heatmap for ${year}; daily values are available in Export CSV or the reporting timeline using Daily.`);const first=new Date(year+'-01-01T00:00:00Z'),dayOffset=(first.getUTCDay()+6)%7;for(let i=0;i<dayOffset;i++)grid.append(el('span'));const endYear=new Date(`${Number(year)+1}-01-01T00:00:00Z`);for(let d=new Date(first);d<endYear;d.setUTCDate(d.getUTCDate()+1)){const key=d.toISOString().slice(0,10),count=map.get(key)||0,cell=el('span',undefined,'heatmap-cell');cell.dataset.level=count?String(Math.min(4,Math.ceil(count/max*4))):'0';const excluded=key<start||key>end||state.start&&key<state.start||state.end&&key>state.end;cell.title=excluded?`${key}: outside source coverage or selected date range`:`${key}: ${fnum(count)} records`;if(excluded){cell.style.background='transparent';cell.style.border='1px solid #e0e7e2';}grid.append(cell);}scroll.append(labels,grid);const legend=el('div',undefined,'heatmap-key');legend.append(el('span','Fewer'));for(const color of ['#eef3f0','#cce5d4','#9acdac','#5ca578','#207246']){const i=el('i');i.style.background=color;legend.append(i);}legend.append(el('span','More'));p.append(scroll,legend,el('p','Outlined days are outside source coverage or your selected date range. Empty filled cells mean no matching public records, not that no fraud occurred.','chart-note'));return p;}
async function dataFor(name) {
  const file = name === 'banknotes' ? 'banknotes.json' : manifest.files[name] || `data/${name}.json`;
  if (!cache[name]) {
    cache[name] = readSnapshot('./'+file, {cache:'no-cache'}).catch(error => {
      delete cache[name];
      throw error;
    });
  }
  return cache[name];
}
function renderSummaries(data){
  const editions=[...data.editions].sort((a,b)=>b.periodEnd.localeCompare(a.periodEnd));
  filterSelect('summaryEdition','Publication period',editions.map(e=>[e.id,e.label]),{wide:true});
  const edition=editions.find(e=>e.id===state.summaryEdition),source=getSource(edition.sourceId);
  const available=[['loss','Reported losses (CAD)'],['reports','Published reports'],['victims','Published victims']].filter(([key])=>edition.categories.some(r=>r[key]!==null));
  filterSelect('summaryMetric','Rank categories by',available);resetButton();
  coverage([source],'National publication summary · Source date = page modified date');
  const amount=(value,qualifier,short=false)=>value===null?'N/A':`${qualifier==='over'?'Over ':qualifier==='approximately'?'About ':''}${short?'$'+compact.format(value):fmoney(value)}`;
  const m=metrics();addMetric(m,'National reported losses',amount(edition.totals.loss.value,edition.totals.loss.qualifier,true),'Published headline · Canadian dollars',{accent:true});
  addMetric(m,'National fraud reports',edition.totals.reports?`Over ${fnum(edition.totals.reports.value)}`:'Not published',edition.totals.reports?'Headline count from this publication':'This publication gives losses, not report counts',{textual:!edition.totals.reports});
  addMetric(m,'Reporting period',edition.id==='2025'?'Full year 2025':'Jan–Jun 2026',`${prettyDate(edition.periodStart)} to ${prettyDate(edition.periodEnd)}`,{textual:true});
  addMetric(m,'Selected categories',fnum(edition.categories.length),edition.id==='2025'?'Union of two top-ten lists; duplicates shown once':'Five categories highlighted by the publisher');
  $('#dashboard').append(note('These national summaries do not extend the individual-report timeline. They provide no province, daily, age or contact-method breakdown. Selected categories do not make up a complete national total; missing figures are not zero.',true));
  const rows=summaryRows(edition,state.summaryMetric),max=Math.max(...rows.map(r=>r[state.summaryMetric]??0),1);
  const p=panel(edition.id==='2025'?'Published fraud categories · 2025':'Highlighted fraud losses · January–June 2026','Original publication labels are retained. Category links open related older records for Canada.','NATIONAL');
  const headers=edition.id==='2025'?['Published category','Reports','Victims','Loss (CAD)','Relative '+state.summaryMetric,'Related detailed records']:['Published category','Loss (CAD)','Relative loss','Related detailed records'];
  p.append(table(headers,rows.map(r=>{
    const bar=el('div',undefined,'bar-track'),fill=el('div',undefined,'bar-fill');fill.style.width=`${(r[state.summaryMetric]??0)/max*100}%`;bar.append(fill);
    const historical=el('a',r.reportCategory);historical.href='./?'+searchFromState(historicalCategoryState(r));historical.className='historical-category';historical.title='Explore the related category in older detailed records; this is not a comparable continuation.';
    return edition.id==='2025'?[r.label,fnum(r.reports),fnum(r.victims),amount(r.loss,r.lossQualifier),r[state.summaryMetric]===null?'N/A':bar,historical]:[r.label,amount(r.loss,r.lossQualifier),bar,historical];
  }),{numeric:edition.id==='2025'?[1,2,3]:[1]}));
  p.append(el('p',edition.id==='2025'?'Dollar amounts are rounded as published. N/A is retained for identity fraud, personal information and phishing; it does not establish absence of harm. Report and victim counts describe this publication, not the older CSV subset.':'Amounts are approximate. This publication supplies no category report counts or victim counts. Six months of losses must not be treated as a full year or annualized.','chart-note'),link('Read the official publication',source.url));$('#dashboard').append(p);
  if(edition.comparisons.length){const comparison=panel('2025 reference figures quoted in this publication','These are the older-period values quoted by the August 2026 article, preserved separately from the February 2026 top-ten release.','SOURCE CONTEXT');comparison.append(table(['Category in this publication','Full-year 2025 loss quoted','January–June 2026 loss'],edition.comparisons.map(r=>[r.label,amount(r.loss,r.lossQualifier),amount(edition.categories.find(c=>c.label===r.label).loss,'approximately')]),{numeric:[1,2]}),note(`The periods have different lengths. No growth rate is calculated. This article quotes ${amount(edition.comparisons.find(r=>r.label==='Bank investigator fraud').loss,'approximately',true)} for bank investigator fraud in 2025; the 2025 top-ten publication lists ${amount(data.editions.find(e=>e.id==='2025').categories.find(r=>r.label==='Fraud investigator').loss,'rounded',true)} under “Fraud investigator”. Category wording and publication figures can differ; each edition is retained separately.`));$('#dashboard').append(comparison);}
  const method=panel('How this links to the detailed records','Connected by topic, with each dataset kept intact.');method.append(table(['Published wording','Related older category'],edition.categories.filter(r=>r.label!==r.reportCategory).map(r=>[r.label,r.reportCategory])),note('These links are editorial navigation aids, not a verified statistical crosswalk. For example, Relationship links to Romance and Fraud investigator links to Bank Investigator. A link resets province, age, contact method and dates to the full Canadian extract. Figures from the two views must not be added together or used to infer missing months.'),el('p','The weekly refresh rechecks these reviewed publication URLs and records revisions. Newly issued publications need to be reviewed and added; the tool does not automatically discover every new article.','smallprint'));$('#dashboard').append(method);
  exportRows=summaryExport(edition,source);$('#app-status').textContent=`${edition.label} · Source page modified ${prettyDate(source.publishedAt)} · Checked ${prettyDate(source.checkedAt)}. CSV preserves period, source and value qualifiers.`;
}
function renderFraud(data){
  let clamped=false;for(const key of ['start','end'])if(state[key]){const next=state[key]<data.coverageStart?data.coverageStart:state[key]>data.coverageEnd?data.coverageEnd:state[key];clamped ||= next!==state[key];state[key]=next;}
  coverage([getSource('cafc')||manifest.sources.find(s=>s.id.includes('cafc'))],'Report receipt dates · CAD · Public extract');
  filterSelect('country','Country',[...data.dictionaries.country].sort(),{all:'All countries',fallback:'Canada'});
  const countryIndex=data.columns.indexOf('country'),provinceIndex=data.columns.indexOf('province'),countryCode=data.dictionaries.country.indexOf(state.country);
  const visibleProvinces=[...new Set(data.rows.filter(r=>!state.country||r[countryIndex]===countryCode).map(r=>data.dictionaries.province[r[provinceIndex]]))].sort();
  filterSelect('province','Province / territory',visibleProvinces,{all:'All provinces'});
  filterSelect('category','Fraud category',[...data.dictionaries.category].sort(),{all:'All categories',wide:true});
  filterSelect('method','Solicitation method',[...data.dictionaries.method].sort(),{all:'All methods'});
  dateFilter('start','From',data.coverageStart,data.coverageEnd);dateFilter('end','Through',data.coverageStart,data.coverageEnd);
  filterSelect('interval','Time interval',[['month','Monthly'],['week','Weekly (Monday)'],['day','Daily'],['year','Yearly']]);
  filterSelect('metric','Compare by',[['reports','Report records'],['loss','Losses (CAD)'],['victims','Victims']]);
  resetButton();
  const advanced=el('details');advanced.className='advanced-filters';advanced.append(el('summary','More filters: victim status and age'));
  const more=el('div',undefined,'filters');
  for(const [key,label] of [['complaint','Complaint status'],['age','Age range']]){filterSelect(key,label,data.dictionaries[key],{all:'All'});more.append($('#filters').lastElementChild);}advanced.append(more);$('#filters').append(advanced);
  const summary=cafcSummary(data,state);if(clamped)$('#dashboard').append(note('Dates outside the published extract have been limited to its coverage. Unpublished dates are not counted as zero.',true));
  const newer=manifest.sources.filter(s=>s.id.startsWith('cafc-summary-')).sort((a,b)=>b.coverageEnd.localeCompare(a.coverageEnd))[0];
  if(newer){const banner=el('div',undefined,'summary-banner');banner.append(el('p',`Newer national summaries are available through ${prettyDate(newer.coverageEnd)}. Detailed report records still end ${prettyDate(data.coverageEnd)}.`));const button=el('button','View recent CAFC summaries','button-secondary');button.type='button';button.dataset.view='summaries';banner.append(button);$('#dashboard').append(banner);}
  const m=metrics();addMetric(m,'Report records',fnum(summary.reports),`${state.country||'All countries'} · ${state.province||'All provinces'}`);addMetric(m,'Victims recorded',fnum(summary.victims),'Published victim field; not unique people');addMetric(m,'Reported losses', '$'+compact.format(summary.loss),'Canadian dollars · not all fraud losses',{accent:true});addMetric(m,'Leading category',summary.categories[0]?.key||'No matching data',`Ranked by ${state.metric==='loss'?'recorded losses':state.metric==='victims'?'victims':'report records'}`,{textual:true});
  if(state.country!=='Canada')$('#dashboard').append(note('This selection includes records outside Canada or records with another country designation. It is not a Canadian national total.',true));
  if(state.start&&state.end&&state.start>state.end)$('#dashboard').append(note('The start date is after the end date. Choose an earlier start date.',true));
  const periodStart=state.start||data.coverageStart,periodEnd=state.end||data.coverageEnd;
  const comparison=completeWeekComparison(summary.daily,periodStart,periodEnd,state.metric);
  if(comparison){const band=el('section',undefined,'week-comparison');band.setAttribute('aria-label','Latest two complete reporting weeks in this selection');const format=state.metric==='loss'?fmoney:fnum;for(const [label,range,value]of [['Latest complete week',`${comparison.currentStart} to ${comparison.currentEnd}`,format(comparison.current)],['Previous complete week',`${comparison.previousStart} to ${comparison.previousEnd}`,format(comparison.previous)],['Week-over-week change','Same filters · reported '+(state.metric==='loss'?'losses':state.metric),comparison.percent===null?'No percentage baseline':`${comparison.percent>0?'+':''}${comparison.percent.toFixed(1)}%`]]){const part=el('div');part.append(el('span',label),el('strong',value),el('small',range));band.append(part);}$('#dashboard').append(band);}
  const trend=panel('Reports over time',`${state.interval==='week'?'Weeks begin Monday':state.interval==='day'?'Daily receipt dates':state.interval==='year'?'Annual receipt totals':'Monthly receipt totals'} · ${state.category||'All fraud categories'}`,state.metric==='loss'?'CAD':state.metric.toUpperCase());
  const series=completePeriods(summary.timeline,state.interval,state.start||data.coverageStart,state.end||data.coverageEnd);
  chart(trend,series,{metric:state.metric,unit:state.metric==='loss'?'Dollars':'',label:state.metric==='loss'?'Recorded losses':'Report records'});
  trend.append(el('p','The date is when a report was received, not necessarily when the fraud occurred. First and last periods may be partial. Zero means no matching published records.','chart-note'),dataDisclosure(['Period','Report records','Victims','Loss (CAD)'],series.map(r=>[r.key,fnum(r.reports),fnum(r.victims),fmoney(r.loss)]),[1,2,3]));$('#dashboard').append(trend);
  const row=el('div',undefined,'panel-row');row.append(ranking('The fraud types behind the numbers','Categories ranked within your current filters.',summary.categories,state.metric),ranking('Where reports come from','Location as recorded in the public extract.',summary.provinces,state.metric));$('#dashboard').append(row);
  const row2=el('div',undefined,'panel-row');row2.append(ranking('How contact was made','Reported solicitation method; not every report specifies one.',summary.methods,state.metric));
  const sev=panel('Losses are uneven','Loss distribution across matching report records.','SEVERITY');sev.append(table(['Recorded loss','Records'],summary.bins.map(r=>[r.key,fnum(r.reports)]),{numeric:[1]}));sev.append(el('p',`Among ${fnum(summary.positiveCount)} records with a positive loss: median ${fmoney(summary.median)}, 90th percentile ${fmoney(summary.p90)}, maximum ${fmoney(summary.maximum)}. These are record-level amounts, not unique-person losses.`,'chart-note'));row2.append(sev);$('#dashboard').append(row2);
  const seasonal=monthlySeasonality(summary.daily,periodStart,periodEnd,state.metric);const seasonPanel=panel('Seasonality across the selected dates','Average per covered day, grouped by calendar month. Each month can contain a different mix of years.','DAILY AVERAGE');chart(seasonPanel,seasonal,{metric:'average',unit:state.metric==='loss'?'Dollars':'',label:'Average '+state.metric+' per covered day',bars:true,color:'#688fc3'});seasonPanel.append(el('p','Dividing by covered days avoids comparing a partial-year monthly total with several complete years. A pattern may also reflect changing reporting, category mix or source coverage.','chart-note'),dataDisclosure(['Month','Covered days','Selected total','Average per day'],seasonal.map(r=>[r.key,fnum(r.days),state.metric==='loss'?fmoney(r.total):fnum(r.total),r.average===null?'Outside selection':state.metric==='loss'?fmoney(r.average):r.average.toLocaleString('en-CA',{maximumFractionDigits:1})]),[1,2,3]));$('#dashboard').append(seasonPanel);
  const calendar=heatmap(summary,data.coverageStart,data.coverageEnd);if(calendar)$('#dashboard').append(calendar);
  $('#dashboard').append(note('CAFC public records are reports, including attempts. They are not verified criminal findings or a count of unique people. Losses are recorded amounts; underreporting and missing information limit comparisons. The CAFC extract and police series must not be added together.'));
  exportRows=()=>decodedCafcRows(data,summary.rows);
  $('#app-status').textContent=`${fnum(summary.reports)} matching public records · ${summary.first||'No date'} to ${summary.last||'no date'}`;
}

function sourceFootnotes(data,source){const notes=data.notes?.[source]||[];if(!notes.length)return null;const d=el('details'),s=el('summary','Official table notes and quality flags');d.append(s);if(data.qualityFlags){d.append(el('p',Object.entries(data.qualityFlags).filter(([k])=>k).map(([k,v])=>`${k}: ${v}`).join(' · '),'smallprint'));}for(const n of notes)d.append(el('p',`${n.id}. ${n.text}`,'smallprint'));return d;}

function renderPolice(data){
  const sourceLabels={'police-annual':'Annual cybercrime','police-quarterly':'Preliminary quarterly cybercrime','police-offences':'Annual cybercrime by violation'};
  filterSelect('policeSource','Statistical series',unique(data.rows,'source').map(s=>[s,sourceLabels[s]||s]),{wide:true});
  let sourceRows=data.rows.filter(r=>r.source===state.policeSource);filterSelect('geo','Geography',unique(sourceRows,'geo'),{wide:true,fallback:'Canada'});
  let geoRows=sourceRows.filter(r=>r.geo===state.geo);filterSelect('offence','Violation',unique(geoRows,'offence'),{wide:true,fallback:'Total, all violations'});
  let offenceRows=geoRows.filter(r=>r.offence===state.offence);filterSelect('measure','Measure',unique(offenceRows,'measure'),{fallback:'Incidents'});resetButton();
  const rows=policeSeries(data.rows,state),latest=rows.at(-1),available=rows.filter(r=>r.value!==null),source=getSource(state.policeSource);
  coverage([source],state.policeSource==='police-quarterly'?'Preliminary · reporting coverage varies':'Published police statistics');
  const m=metrics();addMetric(m,'Latest published period',latest?.period||'No data',state.policeSource==='police-quarterly'?'Preliminary quarterly release':'Annual statistical release',{textual:true});addMetric(m,state.measure,latest?measureFormat(latest.value,''):'Not available',latest?.status?`Source flag: ${latest.status}`:'Selected geography and violation',{accent:true});addMetric(m,'Geography',state.geo,'One published geographic series',{textual:true});addMetric(m,'Published observations',fnum(available.length),`${fnum(rows.length-available.length)} suppressed or unavailable values`);
  if(state.policeSource==='police-quarterly')$('#dashboard').append(note('Quarterly figures are preliminary. Participating police services and population coverage vary between quarters; avoid interpreting differences as a precise growth rate. Year-to-date figures overlap quarterly figures and must not be added to them.',true));
  const p=panel(state.offence,`${state.geo} · ${state.measure}`,state.policeSource==='police-quarterly'?'PRELIMINARY':'OFFICIAL TABLE');chart(p,rows.map(r=>({key:r.period,value:r.value})),{label:state.measure,color:'#6289c7',bars:rows.length<=14});p.append(dataDisclosure(['Period',state.measure,'Source flag'],rows.map(r=>[r.period,measureFormat(r.value,''),r.status||'—']),[1]));$('#dashboard').append(p);
  const comparison=panel('Compare geographies',`${latest?.period||''} · same violation and measure. Geographic totals overlap; do not sum this table.`,'LATEST PERIOD');
  const compare=sourceRows.filter(r=>r.period===latest?.period&&r.offence===state.offence&&r.measure===state.measure).sort((a,b)=>(b.value??-1)-(a.value??-1));comparison.append(table(['Geography','Level',state.measure,'Flag'],compare.map(r=>[r.geo,r.geoLevel,measureFormat(r.value,''),r.status||'—']),{numeric:[2]}));$('#dashboard').append(comparison);
  $('#dashboard').append(note(source?.note||'Police-recorded incidents are a different population from CAFC reports. Multiple violations, geographic totals and different measures are not additive. Missing or suppressed values remain missing.'));
  const footnotes=sourceFootnotes(data,state.policeSource);if(footnotes)$('#dashboard').append(footnotes);exportRows=rows;$('#app-status').textContent=`${fnum(rows.length)} observations · ${state.geo} · ${state.measure}`;
}
function renderBusiness(data){
  const labels={'business-incidents':'Cyber security incidents','business-reporting':'Reporting to police','business-prevention-cost':'Prevention & detection spending','business-recovery-cost':'Recovery spending','business-measures':'Cyber security measures','business-impacts':'Incident impacts'};
  filterSelect('businessSource','Survey topic',unique(data.rows,'source').map(s=>[s,labels[s]||s]),{wide:true});
  let rows=data.rows.filter(r=>r.source===state.businessSource);filterSelect('industry','Industry',unique(rows,'industry'),{wide:true,fallback:'Private sector'});rows=rows.filter(r=>r.industry===state.industry);filterSelect('size','Enterprise size',unique(rows,'size'),{fallback:'Total, all enterprises'});rows=rows.filter(r=>r.size===state.size);filterSelect('businessMetric','Survey measure',unique(rows,'metric'),{wide:true});resetButton();
  const series=businessSeries(data.rows,state),latest=series.at(-1),source=getSource(state.businessSource);coverage([source],'Survey estimates · enterprises with 10 or more employees');
  const m=metrics();addMetric(m,'Latest estimate',latest?measureFormat(latest.value,latest.unit):'Not available',latest?.period?`Reference year ${latest.period}`:'No published values',{accent:true});addMetric(m,'Population',latest?.denominator||'See source','Check the denominator before comparing percentages',{textual:true});addMetric(m,'Enterprise size',state.size,'Survey size classification',{textual:true});addMetric(m,'Data quality',latest?.status||'No flag',data.qualityFlags?.[latest?.status]||'See official table quality definitions',{textual:true});
  $('#dashboard').append(note('Survey percentages are estimates, not incident counts. Reporting-to-police measures apply to the survey population stated below; businesses without an incident may be excluded. Industry and size categories overlap and should not be added.'));
  const p=panel(state.businessMetric,`${state.industry} · ${state.size}`,latest?.unit||'SURVEY');chart(p,series.map(r=>({key:r.period,value:r.value})),{label:state.businessMetric,unit:latest?.unit,color:'#8e73b5',bars:true});p.append(dataDisclosure(['Year','Estimate','Unit','Denominator','Quality flag'],series.map(r=>[r.period,measureFormat(r.value,r.unit),r.unit,r.denominator,r.status||'—']),[1]));$('#dashboard').append(p);
  const all=panel('Explore related survey measures',`Same industry and enterprise size · ${latest?.period||'latest available'}`,'PUBLISHED ESTIMATES');const latestRows=rows.filter(r=>r.period===latest?.period);all.append(table(['Measure','Estimate','Population','Flag'],latestRows.map(r=>[r.metric,measureFormat(r.value,r.unit),r.denominator,r.status||'—']),{numeric:[1]}));$('#dashboard').append(all);if(source?.note)$('#dashboard').append(note(source.note));const footnotes=sourceFootnotes(data,state.businessSource);if(footnotes)$('#dashboard').append(footnotes);exportRows=series;$('#app-status').textContent=`${fnum(series.length)} published survey observations · ${state.industry}`;
}
function renderThreats(data){
  coverage([data.source],'Global catalogue · exploitation confirmed by CISA');searchFilter('query','Search vulnerabilities','CVE, vendor, product or keyword');filterSelect('ransomware','Ransomware association',[['all','All entries'],['known','Known use in ransomware']]);resetButton();const rows=threatRecords(data.records,state);
  const m=metrics();addMetric(m,'Matching vulnerabilities',fnum(rows.length),'CISA Known Exploited Vulnerabilities catalogue');addMetric(m,'Known ransomware use',fnum(rows.filter(r=>r.ransomware_known).length),'Unknown status is not evidence of no use',{accent:true});addMetric(m,'Vendors represented',fnum(new Set(rows.map(r=>r.vendor)).size),'Vendor names as provided by CISA');addMetric(m,'Latest addition',rows[0]?.date_added||'No matches','Catalogue addition date; not first exploitation',{textual:true});
  $('#dashboard').append(note(data.source.note||'This is a global technical vulnerability catalogue. It is not a count of Canadian cyberattacks. CISA remediation due dates apply to US federal civilian agencies, not Canadian businesses.'));
  const p=panel('Exploited vulnerability catalogue','Search public descriptions and follow each CVE to the technical record.','GLOBAL CONTEXT');const size=15,maxPage=Math.max(0,Math.ceil(rows.length/size)-1);threatPage=Math.min(threatPage,maxPage);for(const r of rows.slice(threatPage*size,(threatPage+1)*size)){const card=el('article',undefined,'threat-card'),meta=el('div',undefined,'threat-meta');meta.append(link(r.cve,r.url),el('span',`Added ${r.date_added}`));if(r.ransomware_known)meta.append(el('span','Known ransomware use','badge warning'));card.append(meta,el('h3',r.name),el('p',`${r.vendor} · ${r.product}`),el('p',r.description));const details=el('details');details.append(el('summary','Recommended action & source context'),el('p',r.action),el('p',`CISA due date: ${r.due_date}. Ransomware association: ${r.ransomware_known?'Known':'Unknown'}. Due dates apply to US federal civilian agencies.`));card.append(details);p.append(card);}if(!rows.length)p.append(el('p','No vulnerabilities match this search.','empty'));const pagination=el('div',undefined,'pagination'),prev=el('button','Previous'),next=el('button','Next');prev.type=next.type='button';prev.disabled=threatPage===0;next.disabled=threatPage===maxPage;prev.onclick=()=>{threatPage--;render();};next.onclick=()=>{threatPage++;render();};pagination.append(prev,el('span',`Page ${threatPage+1} of ${maxPage+1}`),next);p.append(pagination);$('#dashboard').append(p);exportRows=rows;$('#app-status').textContent=`${fnum(rows.length)} matching entries · Global technical context`;
}
function renderNotes({table:annual,labels,source}){
  const years=Object.keys(annual).sort()
  filterSelect('noteYear','Annual report',years.slice().reverse())
  filterSelect('noteBill','Highlight a bill',bills.map(b=>[String(b),'$'+b]),{fallback:'100'})
  const year=state.noteYear, bill=Number(state.noteBill)
  const row=annual[year], {counts,total,detected,gap,seized,value}=notesFor(row)
  const previous=annual[Number(year)-1]?.TOTCFNIC_EXCL_AN
  const dashboard=$('#dashboard'), m=metrics()
  coverage([], 'Bank of Canada · Annual B4 · '+years[0]+'–'+years.at(-1)+' · Counts exclude $1, $2 and $1,000 bills')
  addMetric(m,'Detected in circulation',fnum(detected),previous?(detected>=previous?'+':'−')+fnum(Math.abs(detected-previous))+' from '+(year-1):'First year shown',{accent:true})
  addMetric(m,'Seized before circulation',fnum(seized),'Police seizures, counted separately')
  addMetric(m,'Face value detected',fmoney(value),'Passed notes · rounded to $1,000')
  addMetric(m,'Year',year,'Annual totals across Canada')
  const board=panel('Counterfeits by design · '+year,'Detected in circulation · Bank of Canada')
  board.classList.add('bank-view')
  const layout=el('div',undefined,'bill-layout'),list=el('div',undefined,'bill-list')
  const detail=el('div',undefined,'bill-detail')
  function pick(k,v,sel){
    state[k]=String(v)
    render().then(()=>$(sel)?.focus({preventScroll:true}))
  }
  bills.forEach((v,i)=>{
    const b=el('button')
    b.dataset.bill=v
    b.setAttribute('aria-pressed',String(v===bill))
    const paper=el('span','$'+v,'bill')
    const track=el('span',undefined,'bill-track')
    track.style.setProperty('--part',100*counts[i]/Math.max(1,...counts)+'%')
    b.append(paper,track,el('b',fnum(counts[i])))
    b.onclick=()=>pick('noteBill',v,'[data-bill="'+v+'"]')
    list.append(b)
  })
  const breakdown=seriesFor(row,labels,bill)
  detail.append(el('h3','$'+bill+' · '+year),el('p',fnum(counts[bills.indexOf(bill)])+' detected across the listed designs'))
  for(const {label,count} of breakdown){
    const entry=el('div')
    entry.append(el('span',label.replace(/^\$\d+ \((.*)\)$/,'$1')),el('b',fnum(count)))
    detail.append(entry)
  }
  if(!breakdown.length)detail.append(note('No design breakdown published here.'))
  layout.append(detail,list)
  board.append(layout,note('The five bars add to '+fnum(total)+'. '+(gap>0?'The headline includes '+fnum(gap)+' more from other series.':gap===0?'That matches the headline.':'The headline differs by '+fnum(-gap)+'.')+' The Bank counts all eligible series in the headline and only selected designs in the bars.'))
  const chart=panel('Follow the $'+bill+' through time','Annual detections for this denomination, selected designs only. Tap a bar to change the report year.','Notes')
  const strip=el('div',undefined,'note-history')
  const vals=years.map(y=>notesFor(annual[y]).counts[bills.indexOf(bill)])
  const peak=Math.max(...vals),peek=el('p',undefined,'bank-read')
  const caption=i=>years[i]+' · '+fnum(vals[i])+' detected $'+bill+' bills'
  const describe=()=>{peek.textContent=caption(years.indexOf(year))+' · Peak '+fnum(peak)+' in '+years[vals.indexOf(peak)]}
  describe()
  years.forEach((y,i)=>{
    const b=el('button')
    b.title=caption(i)
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-pressed',String(year===y))
    b.style.setProperty('--bar',100*vals[i]/Math.max(1,peak)+'%')
    b.onfocus=b.onpointerenter=()=>{peek.textContent=b.title}
    b.onblur=b.onpointerleave=describe
    b.onclick=()=>pick('noteYear',y,'.note-history button[aria-pressed=true]')
    strip.append(b)
  })
  const axis=el('div',undefined,'bank-axis')
  for(const i of [0,Math.floor(years.length/2),years.length-1]) axis.append(el('span',years[i]))
  const proof=el('p',undefined,'chart-note')
  proof.append('Source · ',link('Bank of Canada, formerly B4',bankSource),' · ',link('Annual JSON',source),' · ',link('Selected year',source.replace('1988-01-01',year+'-01-01')+'&end_date='+year+'-12-31'),' · '+year+'-01-01, CFNIC_'+bill+'_TOT_AN_W. Published counts can change with the series shown. These counts alone cannot tell you how likely a bill is to be counterfeit.')
  const coins=el('p',undefined,'chart-note')
  coins.append('Looking for toonies? The RCMP coin table counts exhibits submitted for analysis. A zero in the seizure column means no seizure submissions for that denomination reached the lab that year. These coins are separate from the Bank of Canada bill totals. ',link('Why two seizures came within 29 coins of the RCMP count','https://coolcode.ca/field-notes/counterfeit-toonies-29-coins/#submissions'))
  chart.append(peek,strip,axis,proof,coins)
  dashboard.prepend(board)
  dashboard.append(chart)
  exportRows=years.map(y=>({year:y,...annual[y]}))
  $('#app-status').textContent='Showing '+year+' · Export all '+years.length+' years with original series codes. Blank cells have no published value.'
}

async function renderSources(sequence){
  const annual=note('Counterfeit bills · Separate annual snapshot reviewed December 24, 2026. ');annual.append(link('Bank of Canada B4',bankSource));$('#dashboard').append(annual);
  coverage([],'A refresh checks for newly published data. It does not mean new incidents are available.');
  const m=metrics();addMetric(m,'Public source feeds',fnum(manifest.sources.length),'Official publications and open datasets');addMetric(m,'Snapshot checked',prettyDate(manifest.checkedAt),'Download verification time, not incident date',{textual:true});addMetric(m,'Refresh schedule','Weekly','Failed downloads preserve the last good snapshot',{textual:true});addMetric(m,'Population rule','Keep separate','Reports, incidents, estimates and vulnerabilities',{textual:true});
  const grid=el('div',undefined,'source-grid');for(const s of manifest.sources){const card=el('article',undefined,'source-card');card.append(el('span',s.status||'Published',s.status==='ok'?'badge':'badge warning'),el('h2',s.title),el('p',s.note||'See the source publication for definitions and limitations.'));const dl=el('dl');for(const [label,value]of [['Publisher',s.publisher],['Coverage',s.coverageStart?`${s.coverageStart} to ${s.coverageEnd}`:s.coverageEnd],['Published',s.publishedAt||'Not supplied'],['Checked',prettyDate(s.checkedAt)],['Source rows',fnum(s.recordCount)],['Licence',s.license]]){dl.append(el('dt',label),el('dd',value||'Not supplied'));}const links=el('div',undefined,'source-links');if(s.url)links.append(link('Source & methodology',s.url));if(s.downloadUrl)links.append(link('Download source',s.downloadUrl));card.append(dl,links);if(s.sha256){const d=el('details');d.append(el('summary','Snapshot fingerprint (SHA-256)'),el('p',s.sha256));card.append(d);}grid.append(card);}$('#dashboard').append(grid);
  const definitions=panel('Different sources. Different questions.','Useful comparisons start with the denominator.');definitions.style.marginTop='22px';definitions.append(table(['Dataset','What a value means','What it does not mean'],[['CAFC public records','Reports received, including fraud attempts, published victim fields and recorded losses','A verified offence, unique person, or all fraud in Canada'],['CAFC published summaries','National headline totals and selected categories from a dated publication','New individual records, a complete category breakdown, or a continuation of the CSV timeline'],['Police cybercrime','Incidents or rates recorded by participating police services','The number of CAFC reports or an additive total across violations'],['Business survey','Estimates for the stated enterprise population, industry and size','A census of incidents, or a percentage with a universal denominator'],['CISA KEV','A vulnerability confirmed exploited in the wild','An attack count, Canadian incident count, or proof a particular system is compromised']])) ;$('#dashboard').append(definitions);
  const related = panel('Continue exploring', 'Use a companion tool to follow a domain, warning or enforcement measure.');
  const links = el('div', undefined, 'source-links');
  const destinations = [
    ['RegistrarWatch · registrar comparisons', 'https://coolcode.ca/registrarwatch/'],
    ['ScamTrace · case timelines', 'https://coolcode.ca/scamtrace/'],
    ['AbusePulse · CRTC reporting trends', 'https://coolcode.ca/abusepulse/'],
    ['PhishIntel · Canadian phishing evidence', 'https://coolcode.ca/phishintel/'],
    ['Exploit Graveyard', 'https://coolcode.ca/exploitgraveyard/'],
    ['PatchSignal', 'https://coolcode.ca/patchsignal/'],
    ['ATIP request builder', 'https://coolcode.ca/atip/'],
    ['Dispatch Ledger', 'https://coolcode.ca/dispatchledger/']
  ];
  for (const [label, url] of destinations) links.append(link(label, url));
  related.append(links, el('p', 'The CAFC extract omits reported scam URLs and domains. A domain in a separate source cannot establish which fraud report or loss it belongs to.', 'chart-note'));
  const record = link('RCMP A-2023-09940 · reports resulting in investigations',
    'https://coolcode.ca/atip/#q=A-2023-09940&institution=rcmp-grc&year=2023&record=rcmp-grc%2C2023%2C10%2CA-2023-09940');
  related.append(el('h3', 'Existing access release'), record,
    el('p', 'The index lists a one-page, fully disclosed response about reports and investigations during the beta reporting system through September 2, 2023. Its listing establishes the scope of an earlier release. The underlying values are separate from this dashboard.', 'chart-note'));
  $('#dashboard').append(related);
  const history=panel('Refresh history','Checks, changes and failures are recorded in the repository.');try{const r=await fetch('./data/refresh-history.json',{cache:'no-cache'});if(!r.ok)throw Error();const journal=await r.json();if(sequence!==renderSequence)return;history.append(table(['Check (UTC)','Result','Changed sources'],(journal.runs||[]).slice(0,12).map(run=>[run.checkedAt,run.offlineRebuild?'Rebuilt from saved sources':run.success?'Success':'Failed — last good data retained',fnum(run.changedSources)]),{numeric:[2]}));for(const run of (journal.runs||[]).slice(0,5)){if(!run.changes?.length)continue;const detail=el('details');detail.append(el('summary',`${run.checkedAt}: source changes`),table(['Source','Previous rows','Current rows','Previous coverage end','Current coverage end'],run.changes.map(c=>[getSource(c.source)?.title||c.source,c.previousCount===null?'First snapshot':fnum(c.previousCount),fnum(c.recordCount),c.previousCoverageEnd||'—',c.coverageEnd]),{numeric:[1,2]}));history.append(detail);}}catch{if(sequence!==renderSequence)return;history.append(el('p','Refresh journal could not be loaded. The workflow history below remains available.','smallprint'));}history.append(link('Inspect automated refresh runs','https://github.com/jsdyer/fraudpulse/actions/workflows/refresh-data.yml'),document.createTextNode(' · '),link('Inspect source revisions','https://github.com/jsdyer/fraudpulse/commits/main/web/data/'));$('#dashboard').append(history);exportRows=manifest.sources;$('#app-status').textContent='Source dates and coverage are distinct from the date you opened this page.';
}
function dashboardUrl() {
  return location.pathname+'?'+(searchFromState(state) || 'view=fraud');
}
async function render(preserveLink=false){
  const notes = state.view === 'counterfeit';
  document.body.classList.toggle('note-focus',notes);
  // Show the chosen design counts before the all-denomination summary.
  const coverageBox = $('#coverage');
  if(notes) $('#dashboard').after(coverageBox);
  else $('#filters').before(coverageBox);
  const sequence=++renderSequence;const [eyebrow,title,accent,description]=titles[state.view];$('#view-eyebrow').textContent=eyebrow;$('#view-title').replaceChildren(document.createTextNode(title),el('br'),el('span',accent));$('#view-description').textContent=description;for(const b of document.querySelectorAll('nav [data-view]')){if(b.dataset.view===state.view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  $('#filters').replaceChildren();$('#dashboard').replaceChildren();$('#coverage').hidden=true;$('#app-status').textContent='Loading public data…';$('#export').disabled=true;exportRows=[];
  try {
    if(!manifest){const r=await fetch('./data/manifest.json',{cache:'no-cache'});if(!r.ok)throw Error(`The source manifest could not be loaded (${r.status}).`);manifest=await r.json();}
    if(sequence!==renderSequence)return;
    if(state.view==='sources')await renderSources(sequence);else{const name={counterfeit:'banknotes',fraud:'cafc',summaries:'summaries',police:'police',business:'business',threats:'threats'}[state.view];const data=await dataFor(name);if(sequence!==renderSequence)return;({counterfeit:renderNotes,fraud:renderFraud,summaries:renderSummaries,police:renderPolice,business:renderBusiness,threats:renderThreats})[state.view](data);}
    if(sequence!==renderSequence)return;
    if(preserveLink!==true) history.replaceState(null,'',dashboardUrl());
    $('#export').disabled=false;
  }catch(error){if(sequence!==renderSequence)return;$('#app-status').textContent='This dataset is temporarily unavailable.';$('#dashboard').replaceChildren(note(`${error.message} Try reloading, or inspect the source files on GitHub. No sample or estimated values are substituted.`,true));}
}
document.addEventListener('click',event=>{const button=event.target.closest('button[data-view]');if(!button)return;state.view=button.dataset.view;threatPage=0;render();});
$('#share').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(new URL(dashboardUrl(),location.href).href);$('#app-status').textContent='Link copied. It includes your selected view and filters.';}catch{$('#app-status').textContent='Copy the address from your browser to share this selection.';}});
$('#export').addEventListener('click',()=>{const rows=typeof exportRows==='function'?exportRows():exportRows;if(!rows.length){$('#app-status').textContent='No matching rows to export.';return;}const contents=csv(rows);const url=URL.createObjectURL(new Blob([contents],{type:'text/csv;charset=utf-8;'}));const a=el('a');a.href=url;a.download=`fraudpulse-${state.view}-${new Date().toISOString().slice(0,10)}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('#app-status').textContent=`Exported ${fnum(rows.length)} rows from the current selection.`;});
const openRace = createRace(bankSource);
function arrive(){
  state=stateFromSearch(location.search);
  render(openRace());
}
window.addEventListener('popstate',arrive);
arrive();
