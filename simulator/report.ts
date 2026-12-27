/** The report: one HTML page that needs nothing else. */
import { EVERY, type Checked, type Group } from './aggregate';

export interface Result {
  when: string;
  title: string;
  floors: number;
  runs: number;
  seconds: number;
  overrides: Record<string, number>;
  groups: Group[];
  /** Every set of tricks on its own. */
  variants: Group[];
  checks: Checked[];
}

export function report(now: Result, before?: Result): string {
  const data = JSON.stringify({ now, before, every: EVERY }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Skyspire balance</title>
<style>
:root{color-scheme:light dark;--bg:#fff;--ink:#191919;--ink2:#666;--line:#e4e4e4;--good:#008a17;--bad:#c62828;
--s1:#257de0;--s2:#f47230;--s3:#00b894;--s4:#f2a600;--s5:#ee7fac;--s6:#008a17}
@media (prefers-color-scheme:dark){:root{--bg:#191919;--ink:#efefef;--ink2:#9c9c9c;--line:#333;--good:#3fc75a;--bad:#ff6b6b;
--s1:#338ced;--s2:#e76624;--s3:#00a888;--s4:#d28e05;--s5:#e24d8b;--s6:#0aac23}}
body{margin:0 auto;max-width:1100px;padding:16px;background:var(--bg);color:var(--ink);font:14px/1.4 system-ui,sans-serif}
h1{font-size:20px}h2{font-size:16px;margin-top:32px}p{color:var(--ink2)}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}td,th{border-bottom:1px solid var(--line);padding:4px 8px;text-align:right}
td:first-child,th:first-child{text-align:left}.wrap{overflow-x:auto}.ok{color:var(--good)}.no{color:var(--bad)}
select{font:inherit;margin-right:16px}.legend span{margin-right:14px;white-space:nowrap}.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}
svg{width:100%;height:auto;display:block}svg text{fill:var(--ink2);font-size:11px}
#tip{position:fixed;display:none;background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:6px 8px;pointer-events:none;font-size:12px}
</style>
<h1 id="title"></h1><p id="sub"></p>
<h2>Targets</h2><div class="wrap"><table id="targets"></table></div>
<h2>Charts</h2>
<p><label>Behaviour <select id="behaviour"></select></label><label>Build <select id="lean"></select></label></p>
<div class="legend" id="legend"></div><div id="charts"></div>
<h2>What each trick is worth</h2><p>Hours to the last floor, for players with that trick. The exploits are compared with the min-maxer who only switches builds: below 100% means faster, so the trick pays.</p><div class="wrap"><table id="tricks"></table></div>
<h2>All players</h2><div class="wrap"><table id="all"></table></div>
<div id="tip"></div>
<script>
const {now,before,every}=${data};
const WHO=[['abuser','Bug abuser','--s5'],['minmax','Min-maxer','--s4'],['thinker','Thinker','--s1'],['normal','Normal','--s3'],['wild','No plan','--s2'],['replay','Your run','--s6']];
const $=id=>document.getElementById(id);
const fmt=(v,p)=>v===null||v===undefined?'–':p?Math.round(v*100)+'%':(Math.round(v*100)/100);
$('title').textContent='Skyspire balance – '+now.title;
$('sub').textContent=now.when+' · '+now.runs+' runs to floor '+now.floors+' in '+now.seconds+' s'+(Object.keys(now.overrides).length?' · changed: '+JSON.stringify(now.overrides):'')+(before?' · compared with "'+before.title+'" ('+before.when+', dashed)':'');
const pctMetric=m=>m!=='hours';
const ratio=t=>!!t.against;
const show=(t,v)=>fmt(v,pctMetric(t.metric)&&!ratio(t));
const range=t=>(t.min!==undefined?show(t,t.min):'')+' … '+(t.max!==undefined?show(t,t.max):'');
$('targets').innerHTML='<tr><th>Target</th><th>Wanted</th>'+(before?'<th>Before</th>':'')+'<th>Now</th><th></th></tr>'+now.checks.map(c=>{
const old=before&&before.checks.find(o=>o.label===c.label);
return '<tr><td>'+c.label+'</td><td>'+range(c)+'</td>'+(before?'<td>'+(old?show(c,old.value):'–')+'</td>':'')+'<td>'+show(c,c.value)+'</td><td class="'+(c.ok?'ok':'no')+'">'+(c.ok?'✔ met':'✘ missed')+'</td></tr>'}).join('');
const behaviours=['active','casual','rusher','farmer'],leans=['all','attack','balanced','tank'];
$('behaviour').innerHTML=behaviours.map(b=>'<option>'+b+'</option>').join('');
$('lean').innerHTML=leans.map(b=>'<option>'+b+'</option>').join('');
const median=a=>{if(!a.length)return null;a=[...a].sort((x,y)=>x-y);const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
function series(result,persona,key){
const b=$('behaviour').value,l=$('lean').value;
const gs=result.groups.filter(g=>g.persona===persona&&(g.behaviour===b||persona==='replay')&&(l==='all'||g.lean===l||persona==='wild'||persona==='replay'));
if(!gs.length)return null;
return gs[0][key].map((_,i)=>median(gs.map(g=>g[key][i]).filter(v=>v!==null)));
}
const CHARTS=[['hours','Hours to reach a floor',false],['level','Level on reaching a floor',false],['lost','HP a boss costs (share of max HP)',true],['seconds','Seconds a boss fight takes',false],['retried','Bosses that needed more than one try',true],['old','HP a boss 15 floors back costs',true]];
function draw(){
const W=1060,H=260,L=44,R=8,T=8,B=24;
$('legend').innerHTML=WHO.filter(w=>series(now,w[0],'hours')).map(w=>'<span><i style="background:var('+w[2]+')"></i>'+w[1]+'</span>').join('');
$('charts').innerHTML='';
for(const [key,name,pct] of CHARTS){
const lines=WHO.map(w=>({w,v:series(now,w[0],key),o:before&&series(before,w[0],key)})).filter(l=>l.v);
const n=Math.floor(now.floors/every);
const max=Math.max(pct?0.2:1e-9,...lines.flatMap(l=>[...l.v,...(l.o||[])].filter(v=>v!==null)));
const x=i=>L+(W-L-R)*i/Math.max(1,n-1),y=v=>T+(H-T-B)*(1-v/max);
let svg='';
for(let i=0;i<=4;i++){const v=max*i/4;svg+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="var(--line)"/><text x="'+(L-6)+'" y="'+(y(v)+4)+'" text-anchor="end">'+(pct?Math.round(v*100)+'%':v<10?Math.round(v*10)/10:Math.round(v))+'</text>'}
for(let i=1;i<n;i+=2)svg+='<text x="'+x(i)+'" y="'+(H-6)+'" text-anchor="middle">'+(i+1)*every+'</text>';
const path=v=>{let d='',pen=false;v.slice(0,n).forEach((q,i)=>{if(q===null){pen=false;return}d+=(pen?'L':'M')+x(i)+' '+y(q);pen=true});return d};
for(const l of lines){if(l.o)svg+='<path d="'+path(l.o)+'" fill="none" stroke="var('+l.w[2]+')" stroke-width="1.5" stroke-dasharray="4 4" opacity=".6"/>';svg+='<path d="'+path(l.v)+'" fill="none" stroke="var('+l.w[2]+')" stroke-width="2"/>'}
svg+='<line class="cross" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--ink2)" visibility="hidden"/>';
const box=document.createElement('div');box.innerHTML='<h2>'+name+'</h2><svg viewBox="0 0 '+W+' '+H+'">'+svg+'</svg>';
const el=box.querySelector('svg'),cross=box.querySelector('.cross');
el.onmousemove=e=>{const r=el.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.round(((e.clientX-r.left)/r.width*W-L)/(W-L-R)*(n-1))));
cross.setAttribute('x1',x(i));cross.setAttribute('x2',x(i));cross.setAttribute('visibility','visible');
const tip=$('tip');tip.style.display='block';tip.style.left=Math.min(innerWidth-190,e.clientX+14)+'px';tip.style.top=e.clientY+14+'px';
tip.innerHTML='<b>Floor '+(i+1)*every+'</b><br>'+lines.map(l=>'<i style="display:inline-block;width:8px;height:8px;background:var('+l.w[2]+')"></i> '+l.w[1]+': '+fmt(l.v[i],pct)+(l.o?' (was '+fmt(l.o[i],pct)+')':'')).join('<br>')};
el.onmouseleave=()=>{$('tip').style.display='none';cross.setAttribute('visibility','hidden')};
$('charts').append(box);
}}
$('behaviour').onchange=$('lean').onchange=draw;draw();
const h=(g,f)=>g.hours[f/every-1]??null;
const label=p=>WHO.find(w=>w[0]===p)[1];
const names={'':'no trick','switch':'switches builds','rounds':'goes round all dungeons','switch+rounds':'switches and goes round','switch+discount':'exploit: cheap-build shopping','switch+swap':'exploit: reward swap at the kill','switch+reload':'exploit: reload resets cooldowns','switch+sell':'exploit: Aether to coins','switch+pause':'exploit: dungeon pauses a boss fight','switch+discount+swap+reload+sell+pause':'every exploit at once'};
const leansOf=['attack','balanced','tank'],last=g=>g.hours[g.hours.length-1];
const variants=now.variants||[];
const keys=[...new Set(variants.map(g=>g.persona+'|'+g.habits.join('+')))];
$('tricks').innerHTML='<tr><th>Trick</th>'+leansOf.map(l=>'<th>'+l+' (h)</th>').join('')+'<th>against switching</th></tr>'+keys.map(k=>{
const [p,h]=k.split('|');const mine=leansOf.map(l=>variants.find(g=>g.persona===p&&g.habits.join('+')===h&&g.lean===l));
const ratios=mine.map(g=>{if(!g)return null;const base=variants.find(o=>o.persona==='minmax'&&o.habits.join('+')==='switch'&&o.lean===g.lean);return base&&last(g)&&last(base)?last(g)/last(base):null}).filter(v=>v!==null);
return '<tr><td>'+(names[h]||h)+'</td>'+mine.map(g=>'<td>'+fmt(g?last(g):null)+'</td>').join('')+'<td>'+fmt(median(ratios),true)+'</td></tr>'}).join('');
$('all').innerHTML='<tr><th>Player</th><th>Behaviour</th><th>Build</th><th>Runs</th><th>Reached '+now.floors+'</th><th>Stuck</th><th>h to 50</th><th>h to 100</th><th>h to '+now.floors+'</th><th>Deaths</th><th>Dungeons</th><th>won</th></tr>'+
[...now.groups].sort((a,b)=>WHO.findIndex(w=>w[0]===a.persona)-WHO.findIndex(w=>w[0]===b.persona)||behaviours.indexOf(a.behaviour)-behaviours.indexOf(b.behaviour)).map(g=>
'<tr><td>'+label(g.persona)+'</td><td>'+g.behaviour+'</td><td>'+(g.persona==='wild'?'–':g.lean)+'</td><td>'+g.runs+'</td><td>'+fmt(g.reached,true)+'</td><td>'+fmt(g.stuck,true)+'</td><td>'+fmt(h(g,50))+'</td><td>'+fmt(h(g,100))+'</td><td>'+fmt(h(g,now.floors))+'</td><td>'+g.deaths+'</td><td>'+g.dungeonRuns+'</td><td>'+fmt(g.dungeonWins,true)+'</td></tr>').join('');
</script></html>`;
}
