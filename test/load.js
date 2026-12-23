// 30명 접속: 스트림 + 초당 5회 입력, 조이스틱 값과 전달 지연 확인
const B=process.env.URL||'http://localhost:3000';const post=(u,d)=>fetch(B+u,{method:'POST',body:JSON.stringify(d)}).then(r=>r.json());
(async()=>{const r=await post('/api/room',{});const sent={},lat=[];
const h=await fetch(`${B}/api/host/stream?code=${r.code}&token=${r.token}`);let buf='';(async()=>{const d=new TextDecoder();for await(const c of h.body){buf+=d.decode(c);let i;while((i=buf.indexOf('\n\n'))>=0){const l=buf.slice(0,i);buf=buf.slice(i+2);if(l.startsWith('data:')){const m=JSON.parse(l.slice(5));if(m.t==='in')for(const k in m.d){const t=sent[k+m.d[k][0]];if(t&&m.d[k][3]===m.d[k][0]&&m.d[k][4]===-m.d[k][0])lat.push(performance.now()-t)}}}}})();
const ps=[];for(let i=0;i<30;i++){const p=await post('/api/join',{code:r.code,name:'학생'+i});ps.push(p);fetch(`${B}/api/play/stream?code=${r.code}&id=${p.id}&key=${p.key}`).then(async s=>{for await(const _ of s.body);}).catch(()=>{});}
let n=0;await Promise.all(ps.map(async p=>{for(let k=1;k<=50;k++){sent[p.id+k]=performance.now();await post('/api/play/input',{code:r.code,id:p.id,key:p.key,seq:k,taps:k,jx:k,jy:-k});n++;await new Promise(z=>setTimeout(z,190))}}));
lat.sort((a,b)=>a-b);console.log('inputs',n,'delivered',lat.length,'median',lat[lat.length>>1].toFixed(0),'max',lat.at(-1).toFixed(0),'ms');process.exit()})()
