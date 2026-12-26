// Robot pembaruan Prediksi Bola 7 Liga. Pakai: node robot.js
// 1. Inggris, Italia, Jerman, Prancis: jadwal, skor, dan odds dari football-data.co.uk (gratis, tanpa kunci).
// 2. Liga Champions: jadwal dan skor dari football-data.org, hanya bila rahasia FOOTBALL_DATA_KEY diisi.
// 3. Simulasi: membekukan pilihan sebelum laga. 4. Membuat dist/index.html dari template.html + data/*.json.
// Liga yang sumbernya gagal atau janggal memakai data lama; liga lain tetap diperbarui.
const fs=require('fs'),path=require('path'),vm=require('vm');
const DAY=864e5,BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const iso=t=>new Date(t).toISOString().slice(0,19)+'Z',hari=t=>iso(t).slice(0,10);
const tgl=d=>{const[y,m,h]=d.split('-');return`${+h} ${BLN[m-1]} ${y}`};

const LIGA={
 en:['E0',{'Coventry':'Coventry City','Hull':'Hull City','Ipswich':'Ipswich Town','Leeds':'Leeds United','Man City':'Manchester City','Man United':'Manchester United','Newcastle':'Newcastle United',"Nott'm Forest":'Nottingham Forest','Tottenham':'Tottenham Hotspur'}],
 it:['I1',{'Milan':'AC Milan','Inter':'Inter Milan'}],
 de:['D1',{'Dortmund':'Borussia Dortmund','Leverkusen':'Bayer Leverkusen','Ein Frankfurt':'Eintracht Frankfurt','FC Koln':'FC Köln','Hamburg':'Hamburger SV','Mainz':'Mainz 05',"M'gladbach":'Mönchengladbach'}],
 fr:['F1',{'Paris SG':'Paris Saint-Germain'}]};

function csv(t){
 const R=t.replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>l.replace(/,/g,'').trim()).map(l=>(l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)||[]).map(c=>c.replace(/,$/,'').replace(/^"|"$/g,'').replace(/""/g,'"').trim()));
 const H=R.shift()||[];return R.map(r=>Object.fromEntries(H.map((h,i)=>[h,r[i]??'']).filter(x=>x[0])))}
// Jam di football-data.co.uk memakai waktu London
function utc(d,j){
 const m=/^(\d\d?)\/(\d\d?)\/(\d{2,4})$/.exec(d),k=/^(\d\d?):(\d\d)/.exec(j||'')||[0,15,0];if(!m)return null;
 const y=+m[3]<100?2000+ +m[3]:+m[3],t=Date.UTC(y,m[2]-1,m[1],k[1],k[2]);
 const h=+new Date(t).toLocaleString('en-GB',{timeZone:'Europe/London',hour:'2-digit',hourCycle:'h23'}),g=(h-new Date(t).getUTCHours()+24)%24;
 return t-g*36e5}
const skor=s=>/^\d+$/.test(s||'')?+s:null;

// Statistik tim dari daftar laga selesai [{h,a,t,x,y}]
function statistik(M){
 const S={},T=n=>S[n]??={h:[0,0,0,0,0,0],a:[0,0,0,0,0,0],f:'',last:''};
 for(const m of [...M].sort((p,q)=>p.t-q.t))for(const [n,k,g,l] of [[m.h,'h',m.x,m.y],[m.a,'a',m.y,m.x]]){
  const s=T(n),v=s[k],r=g>l?1:g===l?2:3;v[0]++;v[r]++;v[4]+=g;v[5]+=l;s.f=(s.f+'WDL'[r-1]).slice(-6);s.last=hari(m.t)}
 return S}
const main=t=>t.h[0]+t.a[0],jml=(o,i)=>o.h[i]+o.a[i];

// Masukkan laga selesai dan jadwal ke dokumen liga d. J: [{h,a,t,o?}]
function terapkan(d,M,J,now,sumber){
 const N=Object.keys(d.tm),S=statistik(M);
 for(const m of [...M,...J])for(const n of [m.h,m.a])if(!N.includes(n))throw Error('tim tidak dikenal: '+n);
 for(const n of N){if(!S[n])throw Error('tidak ada hasil untuk '+n);if(main(S[n])<main(d.tm[n]))throw Error(`hasil ${n} di sumber tertinggal dari data yang ada`)}
 for(const n of N){const t=d.tm[n];Object.assign(t,{h:S[n].h,a:S[n].a,f:S[n].f,last:[t.last||'',S[n].last].sort().pop()})}
 d.teams=N.sort((a,b)=>jml(S[b],1)*3+jml(S[b],2)-jml(S[a],1)*3-jml(S[a],2)).map(n=>[n,main(S[n]),jml(S[n],4),jml(S[n],5)].join(',')).join('\n');
 const akhir=hari(Math.max(...M.map(m=>m.t)));d.asOf=tgl(akhir);d.src=sumber;
 d.tmSrc0??=d.tmSrc;d.tmSrc=`${d.tmSrc0}. Skor, form, dan catatan kandang otomatis dari ${sumber} sampai ${tgl(akhir)}`;
 const key=x=>x.h+'|'+x.a,R=new Map((d.res||[]).map(x=>[key(x),x]));
 for(const m of M)if(m.t>now-60*DAY)R.set(key(m),{h:m.h,a:m.a,t:iso(m.t),s:m.x+'-'+m.y});
 d.res=[...R.values()].sort((a,b)=>a.t<b.t?-1:1);
 const F=new Map((d.fx||[]).filter(x=>Date.parse(x.t)>now-30*DAY).map(x=>[key(x),x]));d.od??={};d.odD??={};
 for(const x of J){
  const k=key(x),e=F.get(k)||{h:x.h,a:x.a};e.t=iso(x.t);F.set(k,e);
  if(x.o&&x.t>now&&JSON.stringify(x.o)!==JSON.stringify(d.od[k])){
   d.od[k]=x.o;d.odD[k]=hari(now);
   if(now-Date.parse(d.tmAt)>3*DAY)delete e.p} // peluang pembanding manual sudah usang dibanding odds baru
 }
 for(const k in d.od)if(!F.has(k)){delete d.od[k];delete d.odD[k]}
 d.fx=[...F.values()].sort((a,b)=>a.t<b.t?-1:a.t>b.t?1:0);d.updatedAt=iso(now)}

function odds(r){for(const p of ['Avg','B365','Max']){const o=['H','D','A'].map(k=>+r[p+k]);if(o.every(v=>v>1))return o}}
function bacaLiga(k,musim,jadwal,now){
 const[div,peta]=LIGA[k],nm=n=>peta[n]||n,M=[],J=[];
 for(const r of csv(musim)){if(r.Div!==div)continue;const t=utc(r.Date,r.Time),x=skor(r.FTHG),y=skor(r.FTAG);if(t&&x!=null&&y!=null)M.push({h:nm(r.HomeTeam),a:nm(r.AwayTeam),t,x,y})}
 for(const r of csv(jadwal)){if(r.Div!==div)continue;const t=utc(r.Date,r.Time);if(t>now-DAY)J.push({h:nm(r.HomeTeam),a:nm(r.AwayTeam),t,o:odds(r)})}
 if(!M.length)throw Error('tidak ada hasil terbaca');return[M,J]}

// ---- Liga Champions (football-data.org). Nama tim harus cocok satu lawan satu, kalau tidak liga ini dilewati.
const norm=s=>s.replace(/[øØ]/g,'o').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const ALIAS={'Inter Milan':'inter','Bayern Munich':'bayern','Sporting CP':'sporting','PSV Eindhoven':'psv','AEK Athens':'aek','Shakhtar Donetsk':'shakhtar','Slavia Praha':'slavia','Slovan Bratislava':'slovan'};
function cocokkan(N,tim){
 const P={};for(const n of N){const w=norm(ALIAS[n]||n).split(' '),c=tim.filter(t=>{const z=new Set(norm([t.name,t.shortName].join(' ')).split(' '));return w.every(x=>z.has(x))});
  if(c.length!==1)throw Error(`nama ${n} cocok dengan ${c.length} tim: ${c.map(t=>t.name).join(', ')}`);
  if(P[c[0].id])throw Error(`${c[0].name} cocok dengan dua tim`);P[c[0].id]=n}
 return P}
function bacaUcl(d,j,now){
 const L=(j.matches||[]).filter(m=>m.homeTeam?.id&&m.awayTeam?.id),G=L.filter(m=>m.stage==='LEAGUE_STAGE');if(!G.length)throw Error('fase liga tidak ditemukan');
 const tim=[...new Map(G.flatMap(m=>[m.homeTeam,m.awayTeam]).map(t=>[t.id,t])).values()],P=cocokkan(Object.keys(d.tm),tim),M=[],J=[],X=[];
 for(const m of L){const h=P[m.homeTeam.id],a=P[m.awayTeam.id],t=Date.parse(m.utcDate);if(!h||!a)continue;
  if(m.status==='FINISHED'){const s=m.score.duration==='REGULAR'?m.score.fullTime:m.score.regularTime;if(s?.home==null||s?.away==null)continue;(m.stage==='LEAGUE_STAGE'?M:X).push({h,a,t,x:s.home,y:s.away})}
  else if(['SCHEDULED','TIMED'].includes(m.status)&&t>now)J.push({h,a,t})}
 return[M,J,X]}

// ---- Data manual yang basi tidak dipakai lagi: absen dan kursi pelatih kosong setelah 30 hari
function bersihkan(d,now){
 if(!d.tm||now-Date.parse(d.tmAt)<=30*DAY)return;
 for(const t of Object.values(d.tm)){delete t.ab;if(t.co&&(!t.co[0]||/sementara/.test(t.co[0])))delete t.co}}

// ---- Simulasi: memakai model di template.html. Pilihan laga yang sudah mulai tidak pernah diubah.
function simulasi(tpl,D,now){
 const src=tpl.match(/<script>\s*(\{[\s\S]*\})\s*<\/script>/)[1].replace(/\}\s*$/,'globalThis.X={S,DB,L,model,teams};}');
 const el=()=>new Proxy(function(){},{get:(t,p)=>p===Symbol.toPrimitive?()=>'':p in t?t[p]:el(),set:(t,p,v)=>(t[p]=v,true),apply:()=>el()});
 const els={data:{textContent:'{}'}},ctx=vm.createContext({console,Date,Math,Intl,JSON,setTimeout:()=>0,clearTimeout:()=>0,document:{getElementById:i=>els[i]??=el()},window:{},localStorage:{getItem:()=>null,setItem(){}}});
 vm.runInContext(src,ctx);const{S,DB,L,model,teams}=ctx.X,key=g=>[g.k,g.h,g.a].join('|'),P=new Map((D.sim?.picks||[]).map(g=>[key(g),g]));let baru=0;
 for(const k in L)DB[k]=D[k];
 for(const k in L){const d=D[k];S.lg=k;const nm=new Set(teams().map(t=>t.n));
  for(const x of d.fx||[]){const o=d.od?.[x.h+'|'+x.a],t=Date.parse(x.t),id=[k,x.h,x.a].join('|'),e=P.get(id);
   if(t<=now||e&&Date.parse(e.t)<=now||!o||!nm.has(x.h)||!nm.has(x.a))continue;
   const R=model({},x.h,x.a,t),p=[R[1],R.x,R[2]];if(!e)baru++;
   P.set(id,{k,h:x.h,a:x.a,t:x.t,i:p.indexOf(Math.max(...p)),p:p.map(v=>+v.toFixed(4)),o,od:d.odD?.[x.h+'|'+x.a]||d.odAt,at:iso(now)})}}
 D.sim={picks:[...P.values()].sort((a,b)=>a.t<b.t?-1:a.t>b.t?1:0)};return baru}

const halaman=(tpl,D)=>{const a='/*DATA*/';if(tpl.split(a).length!==2)throw Error('penanda data hilang dari template');return tpl.replace(a,()=>JSON.stringify(D).replace(/</g,'\\u003c'))};

async function ambil(u,h){
 for(let i=0;;i++)try{const r=await fetch(u,{headers:h,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());
   let s=b.toString('utf8');return s.includes('\uFFFD')?b.toString('latin1'):s}catch(e){if(i===2)throw e;await new Promise(z=>setTimeout(z,5000*(i+1)))}}

async function jalan({dir=__dirname,now=Date.now(),get=ambil,kunci=process.env.FOOTBALL_DATA_KEY}={}){
 const p=k=>path.join(dir,'data',k+'.json'),D={},gagal=[],K=['en','it','de','fr','id','ucl','uel','sim'];
 for(const k of K)D[k]=JSON.parse(fs.readFileSync(p(k),'utf8'));
 const coba=async(k,f)=>{const d=structuredClone(D[k]);try{await f(d);D[k]=d;console.log(`${k}: diperbarui, hasil sampai ${d.asOf}, ${d.fx.filter(x=>Date.parse(x.t)>now).length} laga berikutnya`)}catch(e){gagal.push(k);console.log(`::warning::${k}: memakai data lama (${e.message})`)}};
 const w=new Date(now),y=w.getUTCMonth()>=6?w.getUTCFullYear():w.getUTCFullYear()-1,ms=String(y).slice(2)+String(y+1).slice(2);
 let jadwal=null;const ambilJadwal=async()=>jadwal??=await get('https://www.football-data.co.uk/fixtures.csv');
 for(const k in LIGA)await coba(k,async d=>{const[M,J]=bacaLiga(k,await get(`https://www.football-data.co.uk/mmz4281/${ms}/${LIGA[k][0]}.csv`),await ambilJadwal(),now);terapkan(d,M,J,now,'football-data.co.uk')});
 if(kunci)await coba('ucl',async d=>{const[M,J,X]=bacaUcl(d,JSON.parse(await get('https://api.football-data.org/v4/competitions/CL/matches?season='+y,{'X-Auth-Token':kunci})),now);
  terapkan(d,M,J,now,'football-data.org');for(const m of X)if(!d.res.some(r=>r.h===m.h&&r.a===m.a&&Math.abs(Date.parse(r.t)-m.t)<3*DAY))d.res.push({h:m.h,a:m.a,t:iso(m.t),s:m.x+'-'+m.y})});
 else console.log('ucl: kunci football-data.org belum diisi, memakai data manual');
 for(const k in D)bersihkan(D[k],now);
 const tpl=fs.readFileSync(path.join(dir,'template.html'),'utf8');console.log('simulasi:',simulasi(tpl,D,now),'pilihan baru, total',D.sim.picks.length);
 const h=halaman(tpl,D);fs.mkdirSync(path.join(dir,'dist'),{recursive:true});fs.writeFileSync(path.join(dir,'dist','index.html'),h);
 for(const k of K)fs.writeFileSync(p(k),JSON.stringify(D[k],null,1)+'\n');
 return{D,gagal}}

module.exports={csv,utc,statistik,terapkan,bacaLiga,bacaUcl,cocokkan,jalan,LIGA};
if(require.main===module)jalan().then(({gagal})=>{if(Object.keys(LIGA).every(k=>gagal.includes(k))){console.log('::error::Semua sumber otomatis gagal');fs.writeFileSync(path.join(__dirname,'dist','GAGAL'),'')}});
