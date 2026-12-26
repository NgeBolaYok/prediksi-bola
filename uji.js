// Uji robot dengan data buatan, tanpa internet. Pakai: node uji.js
const fs=require('fs'),os=require('os'),path=require('path'),A=require('assert'),R=require('./robot.js');
const now=Date.parse('2026-12-29T03:17:00Z'),baca=(d,k)=>JSON.parse(fs.readFileSync(path.join(d,'data',k+'.json'),'utf8'));
const salin=()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'bola-'));fs.cpSync(path.join(__dirname,'contoh'),path.join(d,'data'),{recursive:true});fs.copyFileSync(path.join(__dirname,'template.html'),path.join(d,'template.html'));return d};
const H='Div,Date,Time,HomeTeam,AwayTeam,FTHG,FTAG,FTR,AvgH,AvgD,AvgA\n',dmy=t=>new Date(t).toISOString().slice(0,10).split('-').reverse().join('/');
// Musim buatan: tiap tim main 9 kandang dan 9 tandang atau lebih, sebelum 27 Des
function musim(k,lebih=''){
 const[div,peta]=R.LIGA[k],balik=Object.fromEntries(Object.entries(peta).map(([a,b])=>[b,a])),N=Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname,'contoh',k+'.json'),'utf8')).tm).map(n=>balik[n]||n);let s=H,i=0;
 for(let r=1;r<=9;r++)for(let j=0;j<N.length;j++){s+=`${div},${dmy(Date.parse('2026-08-15')+(i++%130)*864e5)},15:00,${N[j]},${N[(j+r)%N.length]},${(j+r)%4},${j%3},,,,\n`}
 return s+lebih}
const JADWAL=H+'E0,02/01/2027,15:00,Man City,Nott\'m Forest,,,,1.40,4.80,7.50\nI1,03/01/2027,19:45,Inter,Milan,,,,2.00,3.40,3.80\n';
const get=ganti=>async u=>{for(const g in ganti)if(u.includes(g)){if(ganti[g]===null)throw Error('HTTP 503');return ganti[g]}
 if(u.includes('fixtures'))return JADWAL;const k=Object.keys(R.LIGA).find(k=>u.endsWith('/2627/'+R.LIGA[k][0]+'.csv'));if(!k)throw Error('alamat tak terduga '+u);return musim(k)};
(async()=>{
 A.equal(new Date(R.utc('26/12/2026','15:00')).toISOString(),'2026-12-26T15:00:00.000Z');
 A.equal(new Date(R.utc('21/08/2026','20:00')).toISOString(),'2026-08-21T19:00:00.000Z');
 A.deepEqual(R.csv('A,B,C\r\n1,"x, y",3\r\n,,\r\n'),[{A:'1',B:'x, y',C:'3'}]);

 // Jalan normal
 let d=salin();const lama=baca(d,'sim').picks;let r=await R.jalan({dir:d,now,get:get({}),kunci:''});A.deepEqual(r.gagal,[]);
 let en=baca(d,'en');const mc=en.fx.find(x=>x.h==='Manchester City'&&x.a==='Nottingham Forest');A.equal(mc.t,'2027-01-02T15:00:00Z');
 A.deepEqual(en.od['Manchester City|Nottingham Forest'],[1.4,4.8,7.5]);A.equal(en.odD['Manchester City|Nottingham Forest'],'2026-12-29');
 for(const t of Object.values(en.tm)){A.equal(t.h[0],t.h[1]+t.h[2]+t.h[3]);A.equal(t.h[0]+t.a[0],18);A.match(t.f,/^[WDL]{6}$/)}
 A.ok(en.teams.split('\n').every(l=>l.split(',')[1]==='18'));A.equal(en.tm.Arsenal.v,baca(salin(),'en').tm.Arsenal.v);
 // Pilihan laga yang sudah mulai tetap sama persis
 const baru=baca(d,'sim').picks,f=g=>g.k+g.h+g.a;let beku=0;
 for(const g of lama)if(Date.parse(g.t)<=now){A.deepEqual(baru.find(x=>f(x)===f(g)),g);beku++}
 A.ok(beku>0);A.ok(baru.find(g=>f(g)==='enManchester CityNottingham Forest'));
 const html=fs.readFileSync(path.join(d,'dist/index.html'),'utf8');A.ok(!html.includes('/*DATA*/'));
 // Dijalankan lagi: tidak ada laga ganda
 await R.jalan({dir:d,now:now+36e5,get:get({}),kunci:''});A.equal(baca(d,'en').fx.length,en.fx.length);A.equal(baca(d,'en').tmSrc,en.tmSrc);A.equal(baca(d,'en').res.length,en.res.length);

 // Sumber mati, tim tak dikenal, atau hasil tertinggal: liga itu memakai data lama
 for(const ganti of [{'E0.csv':null},{'E0.csv':musim('en','E0,27/12/2026,15:00,Wrexham,Arsenal,1,0,H,,,\n')},{'E0.csv':H+'E0,21/08/2026,20:00,Arsenal,Chelsea,1,0,H,,,\n'},{'E0.csv':'<html>rusak</html>'}]){
  d=salin();const a=baca(d,'en');r=await R.jalan({dir:d,now,get:get(ganti),kunci:''});A.deepEqual(r.gagal,['en']);A.deepEqual(baca(d,'en').tm,a.tm);A.equal(baca(d,'en').updatedAt,a.updatedAt)}

 // Absen lebih tua dari 30 hari tidak dipakai
 d=salin();await R.jalan({dir:d,now:Date.parse('2027-01-30T03:00:00Z'),get:get({}),kunci:''});A.ok(Object.values(baca(d,'uel').tm).every(t=>!t.ab));

 // Liga Champions: nama resmi dicocokkan, skor perpanjangan waktu memakai skor 90 menit
 const U=baca(salin(),'ucl'),N=Object.keys(U.tm),resmi={'Inter Milan':'FC Internazionale Milano|Inter','Bayern Munich':'FC Bayern München|Bayern','Sporting CP':'Sporting Clube de Portugal|Sporting CP','PSV Eindhoven':'PSV|PSV','AEK Athens':'AEK|AEK','Bodø/Glimt':'FK Bodø/Glimt|Bodø/Glimt','Atlético Madrid':'Club Atlético de Madrid|Atleti'};
 const T=N.map((n,i)=>{const[a,b]=(resmi[n]||n+' FC|'+n).split('|');return{id:i+1,name:a,shortName:b}}),m=[];
 for(let q=1;q<=4;q++)for(let i=0;i<N.length;i++)m.push({stage:'LEAGUE_STAGE',status:'FINISHED',utcDate:`2026-${8+q}-15T20:00:00Z`.replace('-9-','-09-'),homeTeam:T[i],awayTeam:T[(i+q)%N.length],score:{duration:'REGULAR',fullTime:{home:1,away:0}}});
 m.push({stage:'LAST_16',status:'FINISHED',utcDate:'2026-12-20T20:00:00Z',homeTeam:T[0],awayTeam:T[9],score:{duration:'EXTRA_TIME',regularTime:{home:1,away:1},fullTime:{home:3,away:1}}});
 m.push({stage:'LAST_16',status:'TIMED',utcDate:'2027-03-10T20:00:00Z',homeTeam:T[3],awayTeam:T[8],score:{}},{stage:'FINAL',status:'SCHEDULED',utcDate:'2027-05-30T19:00:00Z',homeTeam:{id:null},awayTeam:{id:null},score:{}});
 d=salin();r=await R.jalan({dir:d,now,get:get({'/CL/':JSON.stringify({matches:m})}),kunci:'x'});A.deepEqual(r.gagal,[]);
 const u=baca(d,'ucl');A.equal(u.res.find(x=>x.t.startsWith('2026-12-20')).s,'1-1');A.ok(u.fx.find(x=>x.h===N[3]&&x.a===N[8]));A.equal(u.tm[N[0]].h[0],4);
 A.throws(()=>R.cocokkan(['Real Madrid'],[{id:1,name:'Real Madrid CF'},{id:2,name:'Real Madrid B'}]),/cocok dengan 2/);
 console.log('Semua uji lulus');
})().catch(e=>{console.error(e);process.exit(1)});
