import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut, updateEmail, updatePassword } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, doc, getDocs, setDoc, deleteDoc, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

/* ControlFinance - app.js (ES module): Firebase, estado, views, graficos, CSV e backup JSON */
/* ---------- utilidades ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now()+Math.random().toString(36).slice(2));
const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const today=new Date().toISOString().slice(0,10), ym=d=>d.slice(0,7);
const addD=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const addM=(m,n)=>{let[y,mo]=m.split('-').map(Number);const d=new Date(y,mo-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const br=d=>d.split('-').reverse().join('/');
const sum=(a,f=x=>x.amount)=>a.reduce((s,x)=>s+f(x),0);
const ic=()=>lucide.createIcons({attrs:{'stroke-width':1.75}});
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
let TT,UT=null;
const toast=m=>{clearTimeout(TT);$('#toast').innerHTML=`<div class="card px-4 py-2 text-sm">${esc(m)}</div>`;TT=setTimeout(()=>$('#toast').innerHTML='',3500)};
function undoToast(msg,fn){clearTimeout(TT);if(UT)clearTimeout(UT.t);UT={fn};
 $('#toast').innerHTML=`<div class="card px-4 py-2 text-sm flex items-center gap-4"><span>${esc(msg)}</span><button class="btn" onclick="undoLast()">Desfazer</button></div>`;
 UT.t=setTimeout(()=>{UT=null;$('#toast').innerHTML=''},6000)}
const undoLast=async()=>{if(!UT)return;const f=UT.fn;clearTimeout(UT.t);UT=null;$('#toast').innerHTML='';try{await f()}catch(e){console.error(e);toast('Não foi possível desfazer: '+(e.message||'erro'))}};
const dlFile=(n,t,m)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click()};
const COLS=['tags','transactions','investments','goalHistory','accounts','boxes'];
const KINDS=['Conta Corrente','Carteira','Corretora','Cartão de Crédito','Outra'];
const LBL={transactions:'Transação',tags:'Categoria',investments:'Ativo',goalHistory:'Meta',accounts:'Conta',boxes:'Caixinha'};
const NAV=[['dash','Visão Geral','layout-dashboard','Geral'],['acc','Contas','landmark','Contas'],['box','Caixinhas','piggy-bank','Caixinhas'],['inv','Investimentos','trending-up','Invest.'],['proj','Projeção de Caixa','activity','Projeção'],['rep','Relatórios','file-text','Relat.'],['cat','Categorias','tag','Categ.'],['cfg','Configurações','settings','Config.']];
const TYPES=['Renda Fixa','Ações','Fundos Imobiliários','Fundos','Previdência','Criptoativos','Outros'];

/* ---------- estado ---------- */
const S={user:null,demo:false,view:'dash',month:ym(today),q:'',chart:'doughnut',tags:[],transactions:[],investments:[],goalHistory:[],accounts:[],boxes:[],editBox:null,imports:[],dacc:'',pacc:'',pjN:3,pjEst:true,pjM:'',editAcc:null,pend:false,editTag:null,f:{from:'',to:'',type:'ALL',tag:'',acc:'',chart:true}};
let CH={}, G=ls.get('cf_goal',{target:50000,monthly:1000,rate:10,months:36,base:0,start:''});
const tn=id=>S.tags.find(t=>t.id===id)||{name:'Sem categoria',color:'#71717A',budget:0};

function seed(){
 const tags=[['Moradia','#6366F1',2400],['Alimentação','#10B981',1100],['Transporte','#F59E0B',600],['Lazer','#EC4899',450],['Saúde','#06B6D4',450],['Receitas','#22C55E',0]].map(([name,color,budget],i)=>({id:'t'+i,name,color,budget}));
 const rows=[['Salário',8500,'INCOME',5,5],['Freelance de design',1800,'INCOME',5,18],['Aluguel',2100,'EXPENSE',0,5],['Condomínio',420,'EXPENSE',0,8],['Supermercado',690,'EXPENSE',1,9],['Restaurantes',310,'EXPENSE',1,15],['Combustível',280,'EXPENSE',2,12],['Streaming',55.9,'EXPENSE',3,10],['Cinema e saídas',220,'EXPENSE',3,20],['Plano de saúde',390,'EXPENSE',4,7]];
 const transactions=[];
 for(let n=0;n<4;n++){const M=addM(ym(today),-n);rows.forEach(([title,a,type,t,d],i)=>{if(title==='Freelance de design'&&n%2)return;const date=M+'-'+String(d).padStart(2,'0');transactions.push({id:'x'+n+'_'+i,title,amount:+(a+(type==='EXPENSE'&&t===1?n*27:0)).toFixed(2),date,type,tagId:'t'+t,status:date<=today?'PAID':'PENDING'})})}
 const accounts=[{id:'a0',name:'Conta Corrente',kind:'Conta Corrente',color:'#10B981',initialBalance:3200},{id:'a1',name:'Carteira',kind:'Carteira',color:'#F59E0B',initialBalance:150},{id:'a2',name:'Cartão de Crédito',kind:'Cartão de Crédito',color:'#6366F1',initialBalance:0}];
 const AM={'Salário':'a0','Freelance de design':'a0','Aluguel':'a0','Condomínio':'a0','Supermercado':'a2','Restaurantes':'a2','Cinema e saídas':'a2','Combustível':'a1'};
 transactions.forEach(x=>{if(AM[x.title])x.accountId=AM[x.title]});
 transactions.filter(x=>ym(x.date)===ym(today)&&x.title==='Plano de saúde').forEach(x=>{x.status='PENDING';x.date=addD(today,-3)});
 transactions.push({id:'xp1',title:'Parcela do IPVA',amount:480,date:addD(today,2),type:'EXPENSE',tagId:'t2',status:'PENDING',accountId:'a0'},{id:'xp2',title:'Fatura do cartão',amount:1250,date:addD(today,12),type:'EXPENSE',tagId:'t0',status:'PENDING',accountId:'a2'});
 transactions.push(...buildSeries({title:'Notebook',amount:4200,date:addM(ym(today),-2)+'-10',type:'EXPENSE',tagId:'t3',status:'PAID',accountId:'a0'},'INSTALLMENT',6,'TOTAL'),
  ...buildSeries({title:'Academia',amount:129.9,date:addM(ym(today),-1)+'-06',type:'EXPENSE',tagId:'t4',status:'PAID',accountId:'a0'},'RECURRING',12));
 const boxes=[{id:'b0',name:'Reserva de Emergência',target:15000,saved:6800,deadline:addD(today,430),color:'#10B981'},{id:'b1',name:'IPVA e Seguro',target:3200,saved:1900,deadline:addD(today,95),color:'#F59E0B'},{id:'b2',name:'Viagem',target:6000,saved:600,deadline:addD(today,240),color:'#6366F1'}];
 const b=addM(ym(today),-8);
 const investments=[['Tesouro Selic 2029','Renda Fixa',12000,b+'-10',10.75],['CDB Banco Digital 110% CDI','Renda Fixa',8000,addM(b,2)+'-15',11.8],['ETF de índice amplo','Ações',5500,addM(b,4)+'-05',12.4],['Fundo imobiliário de papel','Fundos Imobiliários',4200,addM(b,6)+'-20',9.6]].map(([name,type,amount,date,rate],i)=>({id:'i'+i,name,type,amount,date,rate}));
 return{tags,transactions,investments,accounts,boxes,imports:[],goalHistory:[{id:'g0',amount:25000,completedAt:addM(ym(today),-14)+'-28'}]};
}

/* ---------- sanitização: todo registro passa por aqui antes de salvar (formulários, CSV e JSON) ---------- */
const num=(v,d=0)=>{const n=parseFloat(v);return Number.isFinite(n)?n:d};
const str=(v,max)=>String(v??'').trim().slice(0,max);
const dOk=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d))?String(d):today;
function clean(col,o){
 const id=String(o.id||'').replace(/[\/\s]/g,'').slice(0,100)||uid();
 if(col==='tags')return{id,name:str(o.name,60)||'Sem nome',color:/^#[0-9a-fA-F]{6}$/.test(o.color)?o.color:'#71717A',budget:Math.max(0,num(o.budget))};
 if(col==='transactions'){const r={id,title:str(o.title,120)||'Sem título',amount:Math.abs(num(o.amount)),date:dOk(o.date),type:o.type==='INCOME'?'INCOME':'EXPENSE',tagId:str(o.tagId,100),status:o.status==='PENDING'?'PENDING':'PAID'};const ac=str(o.accountId,100);if(ac)r.accountId=ac;const bx=str(o.boxId,100);if(bx)r.boxId=bx;
  if(o.groupId){r.groupId=str(o.groupId,100);r.seq=Math.max(1,Math.round(num(o.seq,1)));r.total=Math.max(r.seq,Math.round(num(o.total,r.seq)));r.kind=o.kind==='INSTALLMENT'?'INSTALLMENT':'RECURRING'}
  return r}
 if(col==='boxes'){const r={id,name:str(o.name,60)||'Caixinha',target:Math.max(0.01,Math.abs(num(o.target,0.01))),saved:Math.max(0,num(o.saved)),color:/^#[0-9a-fA-F]{6}$/.test(o.color)?o.color:'#6366F1'};if(/^\d{4}-\d{2}-\d{2}$/.test(String(o.deadline)))r.deadline=String(o.deadline);return r}
 if(col==='imports')return{id,name:str(o.name,120)||'arquivo',kind:o.kind==='csv'?'csv':'json',count:Math.max(0,Math.round(num(o.count))),times:Math.max(1,Math.round(num(o.times,1))),importedAt:str(o.importedAt,40)||new Date().toISOString()};
 if(col==='accounts')return{id,name:str(o.name,60)||'Conta',kind:str(o.kind,40)||'Outra',color:/^#[0-9a-fA-F]{6}$/.test(o.color)?o.color:'#71717A',initialBalance:num(o.initialBalance)};
 if(col==='investments')return{id,name:str(o.name,100)||'Sem nome',type:str(o.type,40)||'Outros',amount:Math.abs(num(o.amount)),date:dOk(o.date),rate:num(o.rate)};
 return{id,amount:Math.abs(num(o.amount)),completedAt:dOk(o.completedAt)};
}

/* ---------- persistência ---------- */
async function put(col,o){o=clean(col,o);
 if(!S.demo){const{id,...d}=o;await FB.m.setDoc(FB.m.doc(FB.db,'users',S.user.uid,col,id),d)}
 const i=S[col].findIndex(x=>x.id===o.id);i<0?S[col].push(o):S[col][i]=o}
async function rm(col,id){if(!S.demo)await FB.m.deleteDoc(FB.m.doc(FB.db,'users',S.user.uid,col,id));S[col]=S[col].filter(x=>x.id!==id)}
async function putMany(col,list){const L=list.map(o=>clean(col,o));
 if(!S.demo){const b=FB.m.writeBatch(FB.db);L.forEach(o=>{const{id,...d}=o;b.set(FB.m.doc(FB.db,'users',S.user.uid,col,id),d)});await b.commit()}
 L.forEach(o=>{const i=S[col].findIndex(x=>x.id===o.id);i<0?S[col].push(o):S[col][i]=o})}
async function rmMany(col,ids){if(!S.demo){const b=FB.m.writeBatch(FB.db);ids.forEach(id=>b.delete(FB.m.doc(FB.db,'users',S.user.uid,col,id)));await b.commit()}
 S[col]=S[col].filter(x=>!ids.includes(x.id))}
async function putOps(ops){const L=ops.map(({col,o})=>({col,o:clean(col,o)}));
 if(!S.demo){const b=FB.m.writeBatch(FB.db);L.forEach(({col,o})=>{const{id,...d}=o;b.set(FB.m.doc(FB.db,'users',S.user.uid,col,id),d)});await b.commit()}
 L.forEach(({col,o})=>{const i=S[col].findIndex(x=>x.id===o.id);i<0?S[col].push(o):S[col][i]=o})}
/* séries: mesmo dia em cada mês (ajustado ao último dia quando o mês é mais curto) */
function addMC(d,n){const[y,m,dd]=d.split('-').map(Number),t=new Date(Date.UTC(y,m-1+n,1)),last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();
 return t.getUTCFullYear()+'-'+String(t.getUTCMonth()+1).padStart(2,'0')+'-'+String(Math.min(dd,last)).padStart(2,'0')}
function splitAmt(total,n){const c=Math.round(total*100),b=Math.floor(c/n),r=c-b*n;return Array.from({length:n},(_,i)=>(b+(i===n-1?r:0))/100)}
function buildSeries(b,kind,n,mode='EACH'){const gid=uid(),amts=kind==='INSTALLMENT'&&mode==='TOTAL'?splitAmt(b.amount,n):Array(n).fill(b.amount);
 return amts.map((a,i)=>{const date=addMC(b.date,i),r={id:uid(),title:b.title,amount:a,date,type:b.type,tagId:b.tagId||'',status:i===0||date<=today?b.status:'PENDING',groupId:gid,seq:i+1,total:n,kind};if(b.accountId)r.accountId=b.accountId;return r})}
async function loadAll(){if(S.demo){Object.assign(S,seed());return}
 for(const c of [...COLS,'imports']){try{const s=await FB.m.getDocs(FB.m.collection(FB.db,'users',S.user.uid,c));S[c]=s.docs.map(d=>({id:d.id,...d.data()}))}catch(e){if(c!=='accounts'&&c!=='imports'&&c!=='boxes')throw e;S[c]=[];toast('Atualize as regras do Firestore para habilitar '+(c==='accounts'?'as contas':c==='boxes'?'as caixinhas':'o controle de importações')+'.')}}}
const safe=fn=>async(...a)=>{try{await fn(...a)}catch(e){console.error(e);toast(e.code==='permission-denied'?'Sem permissão para salvar. Verifique as regras do Firestore e se você está logado.':e.code==='unavailable'?'Sem conexão com o servidor. Tente novamente.':(e.message||'Erro inesperado'))}};

/* ---------- Firebase (projeto fixo) ---------- */
const firebaseConfig = {
  apiKey: "AIzaSyDiaUq8GoXglJC6VjrD6p252Rr6xu6qJPM",
  authDomain: "controlfinance-9a09e.firebaseapp.com",
  projectId: "controlfinance-9a09e",
  storageBucket: "controlfinance-9a09e.firebasestorage.app",
  messagingSenderId: "940448748659",
  appId: "1:940448748659:web:e90693bb0102ab5e5f8606",
  measurementId: "G-07QML7XRB3"
};
const fbApp=initializeApp(firebaseConfig);
const FB={app:fbApp,auth:getAuth(fbApp),db:getFirestore(fbApp),
 m:{collection,doc,getDocs,setDoc,deleteDoc,writeBatch,signOut,signInWithPopup,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,updateEmail,updatePassword}};
function initAuth(){onAuthStateChanged(FB.auth,u=>{if(S.demo)return;if(u){S.user=u;enter()}else{S.user=null;showAuth()}})}

/* ---------- autenticação ---------- */
const authDo=safe(async k=>{const e=$('#em').value,p=$('#pw').value,m=FB.m;
 if(k==='g')await m.signInWithPopup(FB.auth,new m.GoogleAuthProvider());
 else if(k==='up')await m.createUserWithEmailAndPassword(FB.auth,e,p);
 else await m.signInWithEmailAndPassword(FB.auth,e,p)});
function startDemo(){S.demo=true;S.user={uid:'demo',email:'demo@controlfinance.app'};enter()}
function showAuth(){$('#app').classList.add('hidden');$('#auth').classList.remove('hidden');ic()}
const enter=safe(async()=>{await loadAll();if(!G.start)G.start=S.investments.length?ym(S.investments.map(x=>x.date).sort()[0]):ym(today);
 $('#auth').classList.add('hidden');$('#app').classList.remove('hidden');$('#who').textContent=S.demo?'Modo demonstrativo (offline)':S.user.email||'Conta Google';go('dash')});
async function logout(){if(S.demo){S.demo=false;S.user=null;showAuth()}else if(FB)await FB.m.signOut(FB.auth)}

/* ---------- navegação ---------- */
function go(v){S.view=v;$('#ttl').textContent=NAV.find(n=>n[0]===v)[1];
 $('#sn').innerHTML=NAV.map(([k,l,i])=>`<button class="nv ${k===v?'on':''}" onclick="go('${k}')"><i data-lucide="${i}"></i>${l}</button>`).join('');
 $('#mn').innerHTML=NAV.map(([k,l,i,sh])=>`<button class="nv flex-col items-center gap-1 text-[10px] px-1 flex-none w-[68px] ${k===v?'on':''}" onclick="go('${k}')"><i data-lucide="${i}"></i>${sh}</button>`).join('');
 render();$('#mn .on')?.scrollIntoView?.({inline:'center',block:'nearest'})}
function render(){Object.values(CH).forEach(c=>c.destroy());CH={};
 Chart.defaults.color=css('--mu');Chart.defaults.font.family='Inter';
 S.after=null;$('#view').innerHTML=V[S.view]();ic();if(S.after)S.after()}
function mk(id,type,data,opt){const el=$('#'+id);if(!el)return;if(CH[id])CH[id].destroy();CH[id]=new Chart(el,{type,data,options:{maintainAspectRatio:false,...opt}})}
const gridO=()=>({x:{grid:{display:false}},y:{grid:{color:css('--bd')},ticks:{callback:v=>v.toLocaleString('pt-BR')}}});
const theme=t=>{document.documentElement.dataset.theme=t;ls.set('cf_theme',t);render()};

/* ---------- modal ---------- */
function modal(h,w='max-w-md'){$('#mod').innerHTML=`<div class="fixed inset-0 z-50 flex items-center justify-center p-4" style="background:rgba(0,0,0,.6)" onclick="if(event.target===this)closeM()"><div class="card w-full ${w} p-5 max-h-[90vh] overflow-auto">${h}</div></div>`;ic()}
const closeM=()=>$('#mod').innerHTML='';
const mh=t=>`<div class="flex justify-between items-center mb-4"><h3 class="font-semibold">${t}</h3><button class="ib" onclick="closeM()"><i data-lucide="x"></i></button></div>`;
const opts=(a,sel)=>a.map(([v,l])=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(l)}</option>`).join('');

/* ---------- VIEWS ---------- */
const V={};
function sums(M){const t=S.transactions.filter(x=>ym(x.date)===M&&accOk(x,S.dacc)&&!x.boxId);return{t,i:sum(t.filter(x=>x.type==='INCOME')),e:sum(t.filter(x=>x.type==='EXPENSE'))}}
const dd=x=>Math.round((new Date(x.date+'T00:00:00Z')-new Date(today+'T00:00:00Z'))/864e5);
function dueB(x){if(x.status!=='PENDING')return'';const d=dd(x),inc=x.type==='INCOME';
 if(d<0)return`<span class="badge late"><i data-lucide="alert-circle"></i>${inc?'Atrasada':'Vencida'} há ${-d}d</span>`;
 if(d<=3)return`<span class="badge soon"><i data-lucide="clock"></i>${d===0?(inc?'Receber hoje':'Vence hoje'):(inc?'Receber em ':'Vence em ')+d+'d'}</span>`;return''}
const serB=x=>x.groupId?` <span class="badge ser">${x.kind==='INSTALLMENT'?'Parcela':'Recorrente'} ${x.seq}/${x.total}</span>`:'';
const accOf=x=>S.accounts.some(a=>a.id===x.accountId)?x.accountId:'';
const accName=id=>(S.accounts.find(a=>a.id===id)||{name:'Conta padrão'}).name;
const accOk=(x,f)=>!f||(f==='__def'?accOf(x)==='':accOf(x)===f);
const trs=(l,act=true)=>l.length?l.map(x=>{const t=tn(x.tagId),inc=x.type==='INCOME';
 return`<tr><td class="num mu">${br(x.date)}</td><td>${esc(x.title)}${serB(x)}${x.boxId?' <span class="badge ser">Caixinha</span>':''}${S.accounts.length?`<div class="text-xs mu">${esc(accName(accOf(x)))}</div>`:''}</td><td><span class="inline-flex items-center gap-2"><span class="inline-block w-2 h-2 rounded-full" style="background:${t.color}"></span>${esc(t.name)}</span></td><td><div class="flex flex-wrap gap-1"><span class="badge ${x.status==='PAID'?'ok':''}">${x.status==='PAID'?'Pago':'Pendente'}</span>${dueB(x)}</div></td><td class="num text-right whitespace-nowrap" style="color:${inc?'var(--ac)':'var(--rs)'}">${inc?'+':'−'} ${fmt(x.amount)}</td>${act?`<td class="text-right whitespace-nowrap no-print"><button class="ib" onclick="openTx('${x.id}')"><i data-lucide="pencil"></i></button><button class="ib" onclick="delItem('transactions','${x.id}')"><i data-lucide="trash-2"></i></button></td>`:''}</tr>`}).join(''):`<tr><td colspan="6" class="mu text-center py-8">Nenhum lançamento encontrado. Use Nova Transação para registrar o primeiro.</td></tr>`;

V.dash=()=>{if(S.dacc&&S.dacc!=='__def'&&!S.accounts.some(a=>a.id===S.dacc))S.dacc='';const M=S.month,c=sums(M),p=sums(addM(M,-1)),inv=sum(S.investments);
 const dv=(a,b)=>b?`${a>=b?'+':'−'}${Math.abs((a-b)/b*100).toFixed(1).replace('.',',')}% vs mês anterior`:'Sem comparação com mês anterior';
 const kp=(l,v,s,i,col)=>`<div class="card p-4"><div class="flex justify-between mu text-xs">${l}<i data-lucide="${i}" class="w-4 h-4"></i></div><div class="num text-2xl font-medium mt-2" style="color:${col||'var(--tx)'}">${v}</div><div class="text-xs mu mt-1">${s}</div></div>`;
 const bal=c.i-c.e,ex=c.t.filter(x=>x.type==='EXPENSE');
 const top=[...ex].sort((a,b)=>b.amount-a.amount).slice(0,5);
 const cnt={};S.transactions.filter(x=>x.type==='EXPENSE'&&accOk(x,S.dacc)).forEach(x=>{(cnt[x.title]??=new Set()).add(ym(x.date))});
 const rec=Object.keys(cnt).filter(k=>cnt[k].size>=2).map(k=>[k,[...S.transactions].filter(x=>x.title===k).sort((a,b)=>b.date.localeCompare(a.date))[0]]).slice(0,6);
 const li=(a,b)=>`<div class="flex justify-between py-2 border-b last:border-0" style="border-color:var(--bd)"><span class="truncate pr-3">${esc(a)}</span><span class="num mu">${b}</span></div>`;
 const bs=S.tags.filter(t=>t.budget>0).map(t=>{const s=sum(ex.filter(x=>x.tagId===t.id)),pc=s/t.budget*100;
  return`<div class="card p-4"><div class="flex justify-between"><span class="flex items-center gap-2"><span class="inline-block w-2 h-2 rounded-full" style="background:${t.color}"></span>${esc(t.name)}</span><span class="num text-xs mu">${pc.toFixed(0)}%</span></div><div class="bar my-3"><i style="width:${Math.min(pc,100)}%;background:${pc>=90?'var(--rs)':'var(--ac)'}"></i></div><div class="num text-xs mu">${fmt(s)} de ${fmt(t.budget)}</div></div>`}).join('');
 S.after=()=>{const g={};ex.forEach(x=>g[x.tagId]=(g[x.tagId]||0)+x.amount);const ks=Object.keys(g),bar=S.chart==='bar';
  mk('c1',bar?'bar':'doughnut',{labels:ks.map(k=>tn(k).name),datasets:[{data:ks.map(k=>g[k]),backgroundColor:ks.map(k=>tn(k).color),borderWidth:0,borderRadius:4}]},{cutout:'68%',plugins:{legend:{display:!bar,position:'bottom',labels:{boxWidth:8,usePointStyle:true}}},scales:bar?gridO():{}});drawTable()};
 const accBar=S.accounts.length?`<div class="flex flex-wrap items-center gap-2 mb-4"><span class="mu text-xs">Conta</span><select id="dacc" class="inp" style="width:220px" onchange="S.dacc=this.value;render()">${opts([['','Todas as contas'],['__def','Conta padrão'],...S.accounts.map(a=>[a.id,a.name])],S.dacc)}</select>${S.dacc?'<span class="mu text-xs">Cartões, gráfico, orçamentos e tabela mostram só esta conta.</span><button class="btn" onclick="S.dacc=\'\';render()"><i data-lucide="x"></i>Limpar</button>':''}</div>`:'';
 return`${accBar}<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
 ${kp('Saldo do Mês',fmt(bal),dv(bal,p.i-p.e),'wallet',bal>=0?'var(--ac)':'var(--rs)')}
 ${kp('Receitas',fmt(c.i),dv(c.i,p.i),'arrow-down-left')}
 ${kp('Despesas',fmt(c.e),dv(c.e,p.e),'arrow-up-right')}
 ${kp('Patrimônio Investido',fmt(inv),S.investments.length+' ativos em carteira','landmark')}</div>
 <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
  <div class="card p-4 lg:col-span-2"><div class="flex justify-between items-center mb-3"><h2 class="font-semibold">Despesas por categoria</h2>
   <div class="flex gap-1"><button class="btn ${S.chart==='doughnut'?'btn-p':''}" onclick="S.chart='doughnut';render()">Rosca</button><button class="btn ${S.chart==='bar'?'btn-p':''}" onclick="S.chart='bar';render()">Barras</button></div></div>
   <div style="height:280px"><canvas id="c1"></canvas></div></div>
  <div class="flex flex-col gap-4"><div class="card p-4"><h2 class="font-semibold mb-2">Maiores gastos do mês</h2>${top.map(x=>li(x.title,fmt(x.amount))).join('')||'<p class="mu">Sem despesas no período.</p>'}</div>
  <div class="card p-4"><h2 class="font-semibold mb-2">Despesas recorrentes</h2>${rec.map(([k,x])=>li(k,fmt(x.amount))).join('')||'<p class="mu">Nenhuma recorrência detectada.</p>'}</div></div></div>
 <h2 class="font-semibold mt-6 mb-3">Limites de orçamento</h2><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${bs||'<p class="mu">Defina um teto mensal em Categorias para acompanhar aqui.</p>'}</div>
 <div class="card mt-6"><div class="flex flex-wrap gap-2 justify-between items-center p-4"><h2 class="font-semibold">Transações</h2>
  <div class="flex flex-wrap gap-2"><button class="btn ${S.pend?'btn-p':''}" onclick="S.pend=!S.pend;render()"><i data-lucide="clock"></i>Pendentes (${c.t.filter(x=>x.status==='PENDING').length})${c.t.some(x=>x.status==='PENDING'&&dd(x)<0)?'<span class="inline-block w-1.5 h-1.5 rounded-full" style="background:var(--rs)"></span>':''}</button><input type="month" class="inp" style="width:160px" value="${M}" onchange="S.month=this.value||S.month;render()"><input class="inp" style="width:200px" placeholder="Buscar por título" value="${esc(S.q)}" oninput="S.q=this.value;drawTable()"></div></div>
  <div class="ov"><table><thead><tr><th>Data</th><th>Título</th><th>Categoria</th><th>Status</th><th class="text-right">Valor</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`};
/* ---------- Projeção de Caixa (tela própria) ---------- */
const mlab=M=>{const[y,m]=M.split('-');return['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+m-1]+'/'+y};
const tkey=x=>x.type+'|'+x.title.trim().toLowerCase();
function projection(N){const cur=ym(today),ok=x=>accOk(x,S.pacc);
 const ini=S.pacc===''?sum(S.accounts,a=>+a.initialBalance||0):S.pacc==='__def'?0:(+S.accounts.find(a=>a.id===S.pacc)?.initialBalance||0);
 const start=ini+sum(S.transactions.filter(x=>ok(x)&&x.status==='PAID'),x=>(x.type==='INCOME'?1:-1)*x.amount);
 const rows=Array.from({length:N+1},(_,i)=>({M:addM(cur,i),inn:0,out:0,ein:0,eout:0,items:[],est:[]})),byM=Object.fromEntries(rows.map(r=>[r.M,r]));
 /* agendados: tudo que está pendente (atrasados entram no mês atual) */
 S.transactions.filter(x=>ok(x)&&x.status==='PENDING').forEach(x=>{const r=byM[ym(x.date)<cur?cur:ym(x.date)];if(!r)return;x.type==='INCOME'?r.inn+=x.amount:r.out+=x.amount;r.items.push(x)});
 /* estimativa: lançamentos avulsos que se repetiram em 2 dos últimos 3 meses e ainda não existem no mês projetado */
 if(S.pjEst){const c=new Map();
  for(let i=1;i<=3;i++){const M=addM(cur,-i);S.transactions.filter(x=>ok(x)&&!x.groupId&&ym(x.date)===M).forEach(x=>{const k=tkey(x),o=c.get(k)||{type:x.type,title:x.title,months:new Set(),tot:0,day:0};o.months.add(M);o.tot+=x.amount;o.day=Math.max(o.day,+x.date.slice(8));c.set(k,o)})}
  c.forEach((o,k)=>{if(o.months.size<2)return;const avg=o.tot/o.months.size;
   rows.forEach(r=>{if(S.transactions.some(x=>ok(x)&&ym(x.date)===r.M&&tkey(x)===k))return;if(r.M===cur&&o.day<+today.slice(8))return;o.type==='INCOME'?r.ein+=avg:r.eout+=avg;r.est.push({title:o.title,type:o.type,amount:avg})})})}
 let bal=start;rows.forEach(r=>{r.net=r.inn+r.ein-r.out-r.eout;bal+=r.net;r.end=bal});
 return{start,rows}}
V.proj=()=>{if(S.pacc&&S.pacc!=='__def'&&!S.accounts.some(a=>a.id===S.pacc))S.pacc='';S.after=drawProj;
 return`<div class="card p-4 mb-4"><h2 class="font-semibold mb-2">Como esta projeção é calculada</h2><ul class="text-xs mu space-y-1 list-disc pl-4">
 <li>Parte do saldo atual: saldos iniciais das contas mais todos os lançamentos já pagos.</li>
 <li>Soma os lançamentos pendentes de cada mês (parcelas, recorrências, contas a pagar e a receber). Pendências atrasadas entram no mês atual.</li>
 <li>Com Estimar pelo histórico ligado, lançamentos avulsos que se repetiram em 2 dos últimos 3 meses (como aluguel e salário) são projetados pela média quando ainda não existem no mês. Parcelas e recorrências cadastradas não são estimadas, pois já têm fim definido.</li>
 <li>Meses com saldo projetado negativo ficam em vermelho. É uma estimativa: não prevê mudança de valores nem lançamentos que você ainda não cadastrou.</li></ul></div><div id="pj">${projHtml()}</div>`};
function projHtml(){const P=projection(S.pjN),neg=P.rows.filter(r=>r.end<0),last=P.rows.at(-1),mn=P.rows.reduce((a,r)=>r.end<a.end?r:a,P.rows[0]);
 const kp=(l,v,s,c)=>`<div class="rounded-lg p-3 border" style="border-color:var(--bd)"><div class="mu text-xs">${l}</div><div class="num text-lg mt-1" style="color:${c}">${v}</div><div class="text-xs mu">${s}</div></div>`,col=v=>v<0?'var(--rs)':'var(--tx)';
 const est=v=>v>0.005?`<div class="text-xs mu">est. ${fmt(v)}</div>`:'';
 const sel=P.rows.find(r=>r.M===S.pjM),th='<thead><tr><th>Data</th><th>Título</th><th>Categoria</th><th>Status</th><th class="text-right">Valor</th></tr></thead>';
 const detail=sel?`<div class="card p-4 mt-4"><div class="flex justify-between items-center mb-3"><h3 class="font-semibold">Detalhamento de ${mlab(sel.M)}</h3><button class="ib" onclick="setPj('pjM','')"><i data-lucide="x"></i></button></div>
  <h4 class="text-xs mu mb-1">Lançamentos agendados${sel.M===ym(today)?' (inclui atrasados)':''}</h4>${sel.items.length?`<div class="ov"><table>${th}<tbody>${trs([...sel.items].sort((a,b)=>a.date.localeCompare(b.date)),false)}</tbody></table></div>`:'<p class="mu text-xs">Nenhum lançamento pendente neste mês.</p>'}
  <h4 class="text-xs mu mt-4 mb-1">Estimativas pelo histórico</h4>${sel.est.length?`<div class="ov"><table><thead><tr><th>Título</th><th>Tipo</th><th class="text-right">Valor estimado</th></tr></thead><tbody>${sel.est.map(e=>`<tr><td>${esc(e.title)}</td><td class="mu">${e.type==='INCOME'?'Entrada':'Saída'}</td><td class="num text-right" style="color:${e.type==='INCOME'?'var(--ac)':'var(--rs)'}">${e.type==='INCOME'?'+':'−'} ${fmt(e.amount)}</td></tr>`).join('')}</tbody></table></div>`:`<p class="mu text-xs">${S.pjEst?'Nenhuma estimativa neste mês.':'Estimativa desligada.'}</p>`}</div>`:'<div class="text-xs mu mt-3">Clique em um mês da tabela para ver o que compõe os valores.</div>';
 return`<div class="card p-4"><div class="flex flex-wrap items-center justify-between gap-3 mb-4"><div><h2 class="font-semibold">Saldo projetado</h2><div class="text-xs mu">Mês atual e próximos ${S.pjN} meses${S.pacc?(', conta: '+(S.pacc==='__def'?'Conta padrão':accName(S.pacc))):', todas as contas'}.</div></div>
 <div class="flex flex-wrap items-center gap-2">${S.accounts.length?`<select id="pacc" class="inp" style="width:200px" onchange="S.pacc=this.value;S.pjM='';renderProj()">${opts([['','Todas as contas'],['__def','Conta padrão'],...S.accounts.map(a=>[a.id,a.name])],S.pacc)}</select>`:''}
 <label class="mu text-xs flex items-center gap-2"><input type="checkbox" ${S.pjEst?'checked':''} onchange="setPj('pjEst',this.checked)">Estimar pelo histórico</label><button class="btn ${S.pjN===3?'btn-p':''}" onclick="setPj('pjN',3)">3 meses</button><button class="btn ${S.pjN===6?'btn-p':''}" onclick="setPj('pjN',6)">6 meses</button></div></div>
 <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">${kp('Saldo atual',fmt(P.start),'Lançamentos pagos e saldos iniciais',col(P.start))}${kp('Saldo projetado em '+mlab(last.M),fmt(last.end),'Fim do período de '+S.pjN+' meses',col(last.end))}${kp('Menor saldo projetado',fmt(mn.end),mlab(mn.M),col(mn.end))}</div>
 ${neg.length?`<div class="card p-3 mb-4 flex gap-3 items-start text-sm" style="border-color:var(--rs)"><i data-lucide="alert-triangle" style="color:var(--rs)"></i><div><b>Saldo projetado negativo</b> em ${neg.map(r=>mlab(r.M)+' ('+fmt(r.end)+')').join(', ')}. Considere adiar despesas, antecipar receitas ou reforçar o saldo.</div></div>`:'<div class="text-xs mu mb-4">Nenhum mês com saldo projetado negativo no período.</div>'}
 <div style="height:280px"><canvas id="c4"></canvas></div>
 <div class="ov mt-4"><table><thead><tr><th>Mês</th><th class="text-right">Entradas</th><th class="text-right">Saídas</th><th class="text-right">Resultado</th><th class="text-right">Saldo projetado</th></tr></thead><tbody>${P.rows.map((r,i)=>`<tr class="clk ${S.pjM===r.M?'sel':''}" onclick="setPj('pjM','${r.M}')"><td>${mlab(r.M)}${i===0?' <span class="mu text-xs">(restante e atrasados)</span>':''}</td><td class="num text-right">${fmt(r.inn+r.ein)}${est(r.ein)}</td><td class="num text-right">${fmt(r.out+r.eout)}${est(r.eout)}</td><td class="num text-right" style="color:${col(r.net)}">${fmt(r.net)}</td><td class="num text-right" style="color:${col(r.end)}">${fmt(r.end)}${r.end<0?' <span class="badge late">Negativo</span>':''}</td></tr>`).join('')}</tbody></table></div></div>${detail}`}
function drawProj(){if(!$('#c4'))return;const P=projection(S.pjN),R=P.rows,end=R.map(r=>+r.end.toFixed(2));
 mk('c4','bar',{labels:R.map(r=>mlab(r.M)),datasets:[
  {type:'bar',label:'Entradas',data:R.map(r=>+(r.inn+r.ein).toFixed(2)),backgroundColor:'#10B981',borderRadius:4,order:2},
  {type:'bar',label:'Saídas',data:R.map(r=>+(r.out+r.eout).toFixed(2)),backgroundColor:'#EF4444',borderRadius:4,order:2},
  {type:'line',label:'Saldo projetado',data:end,borderColor:css('--tx'),backgroundColor:css('--tx'),pointBackgroundColor:end.map(v=>v<0?'#EF4444':css('--tx')),pointRadius:4,borderWidth:2,tension:.2,order:1,segment:{borderColor:c=>c.p1.parsed.y<0?'#EF4444':undefined}}]},
  {plugins:{legend:{position:'bottom',labels:{boxWidth:8,usePointStyle:true}}},scales:gridO()})}
function renderProj(){const el=$('#pj');if(!el)return;el.innerHTML=projHtml();ic();drawProj()}
function setPj(k,v){S[k]=(k==='pjM'&&S.pjM===v)?'':v;renderProj()}

function drawTable(){const q=S.q.toLowerCase(),l=S.transactions.filter(x=>ym(x.date)===S.month&&x.title.toLowerCase().includes(q)&&accOk(x,S.dacc)&&(!S.pend||x.status==='PENDING')).sort((a,b)=>S.pend?a.date.localeCompare(b.date):b.date.localeCompare(a.date));$('#tb').innerHTML=trs(l);ic()}

/* transações */
function openTx(id){const x=S.transactions.find(t=>t.id===id)||{title:'',amount:'',date:today,type:'EXPENSE',tagId:S.tags[0]?.id,status:'PAID',accountId:''};
 modal(`${mh(id?'Editar transação':'Nova transação')}<form onsubmit="saveTx(event,'${id||''}')" oninput="repUI(this)" onchange="repUI(this)">
 <label class="f"><span>Título</span><input name="title" class="inp" required maxlength="120" value="${esc(x.title)}"></label>
 <div class="grid grid-cols-2 gap-3"><label class="f"><span>Valor (R$)</span><input name="amount" type="number" step="0.01" min="0" class="inp num" required value="${x.amount}"></label>
 <label class="f"><span>Data</span><input name="date" type="date" class="inp" required value="${x.date}"></label>
 <label class="f"><span>Tipo</span><select name="type" class="inp">${opts([['EXPENSE','Saída'],['INCOME','Entrada']],x.type)}</select></label>
 <label class="f"><span>Status</span><select name="status" class="inp">${opts([['PAID','Pago'],['PENDING','Pendente']],x.status)}</select></label></div>
 <label class="f"><span>Categoria</span><select name="tagId" class="inp">${opts(S.tags.map(t=>[t.id,t.name]),x.tagId)}</select></label>
 <label class="f"><span>Conta</span><select name="accountId" class="inp">${opts([['','Conta padrão'],...S.accounts.map(a=>[a.id,a.name])],accOf(x))}</select></label>
 ${repBlock(x,id)}
 <div class="flex justify-end gap-2"><button type="button" class="btn" onclick="closeM()">Cancelar</button><button class="btn btn-p">Salvar</button></div></form>`)}
function repBlock(x,id){
 if(id)return x.groupId?`<div class="text-xs mu mb-3">Este lançamento faz parte de uma série (${x.kind==='INSTALLMENT'?'Parcela':'Recorrente'} ${x.seq}/${x.total}).</div><label class="mu text-xs flex items-center gap-2 mb-3"><input type="checkbox" name="apply">Aplicar título, valor, categoria, conta e tipo também às próximas ocorrências</label>`:'';
 return`<label class="f"><span>Repetição</span><select name="rep" class="inp"><option value="NONE">Única</option><option value="RECURRING">Recorrente mensal</option><option value="INSTALLMENT">Parcelado</option></select></label>
 <div id="repRec" class="hidden"><label class="f"><span>Repetir por (meses, de 1 a 24)</span><input name="months" type="number" min="1" max="24" step="1" value="12" class="inp num"></label></div>
 <div id="repIns" class="hidden"><div class="grid grid-cols-2 gap-3"><label class="f"><span>Parcelas (de 2 a 48)</span><input name="parcels" type="number" min="2" max="48" step="1" value="6" class="inp num"></label><label class="f"><span>O valor informado é</span><select name="mode" class="inp"><option value="TOTAL">O total (dividir)</option><option value="EACH">O valor de cada parcela</option></select></label></div></div>
 <p id="repHint" class="mu text-xs mb-3"></p>`}
function repUI(f){const r=f.elements.rep;if(!r)return;const v=r.value;$('#repRec').classList.toggle('hidden',v!=='RECURRING');$('#repIns').classList.toggle('hidden',v!=='INSTALLMENT');
 const a=Math.abs(parseFloat(f.elements.amount.value)),d=f.elements.date.value,h=$('#repHint');
 if(v==='NONE'){h.textContent='';return}if(!(a>0)||!d){h.textContent='Informe valor e data para ver a prévia.';return}
 if(v==='RECURRING'){const n=Math.round(+f.elements.months.value||0);h.textContent=n>=1&&n<=24?`${n} lançamentos mensais de ${fmt(a)}, de ${br(d)} até ${br(addMC(d,n-1))}.`:'Informe de 1 a 24 meses.';return}
 const n=Math.round(+f.elements.parcels.value||0);if(n<2||n>48){h.textContent='Informe de 2 a 48 parcelas.';return}
 const tot=f.elements.mode.value==='TOTAL',p=tot?splitAmt(a,n):Array(n).fill(a);
 h.textContent=`${n} parcelas, de ${br(d)} até ${br(addMC(d,n-1))}. `+(tot?`Total de ${fmt(a)}: ${fmt(p[0])} por parcela`+(p[n-1]!==p[0]?` (a última, ${fmt(p[n-1])})`:'')+'.':`Total de ${fmt(a*n)}.`)}
const saveTx=safe(async(e,id)=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),
 base={title:f.title.trim(),amount:Math.abs(parseFloat(f.amount)),date:f.date,type:f.type,tagId:f.tagId||'',status:f.status,accountId:f.accountId||''};
 if(id){const old=S.transactions.find(x=>x.id===id)||{},cur={...base,id,...(old.groupId?{groupId:old.groupId,seq:old.seq,total:old.total,kind:old.kind}:{})},
  later=f.apply&&old.groupId?S.transactions.filter(x=>x.groupId===old.groupId&&x.seq>old.seq).map(x=>({...x,title:base.title,amount:base.amount,tagId:base.tagId,accountId:base.accountId,type:base.type})):[];
  await putMany('transactions',[cur,...later])}
 else if(f.rep==='RECURRING'){const n=Math.round(+f.months);if(!(n>=1&&n<=24))throw new Error('Informe de 1 a 24 meses.');await putMany('transactions',buildSeries(base,'RECURRING',n))}
 else if(f.rep==='INSTALLMENT'){const n=Math.round(+f.parcels);if(!(n>=2&&n<=48))throw new Error('Informe de 2 a 48 parcelas.');await putMany('transactions',buildSeries(base,'INSTALLMENT',n,f.mode))}
 else await put('transactions',{id:uid(),...base});
 closeM();render()});
function openDelSeries(id){const x=S.transactions.find(t=>t.id===id),lab=(x.kind==='INSTALLMENT'?'Parcela ':'Recorrente ')+x.seq+'/'+x.total;
 modal(`${mh('Excluir lançamento de série')}<p class="mu text-xs mb-4">${esc(x.title)} (${lab}). O que deseja excluir?</p><div class="flex flex-col gap-2"><button class="btn" onclick="delSeries('${id}','ONE')">Somente este lançamento</button><button class="btn" onclick="delSeries('${id}','NEXT')">Este e os próximos</button><button class="btn btn-d" onclick="delSeries('${id}','ALL')">Toda a série</button></div>`)}
const delSeries=safe(async(id,scope)=>{const x=S.transactions.find(t=>t.id===id);if(!x)return closeM();const g=S.transactions.filter(t=>t.groupId===x.groupId),
 list=scope==='ONE'?[x]:scope==='NEXT'?g.filter(t=>t.seq>=x.seq):g;
 await rmMany('transactions',list.map(t=>t.id));closeM();render();
 undoToast(list.length+(list.length>1?' lançamentos excluídos.':' lançamento excluído.'),async()=>{await putMany('transactions',list);render()})});
const delItem=safe(async(col,id)=>{const it=S[col].find(x=>x.id===id);if(!it)return;
 if(col==='transactions'&&it.groupId&&S.transactions.filter(x=>x.groupId===it.groupId).length>1)return openDelSeries(id);
 await rm(col,id);render();
 undoToast(LBL[col]+' excluído(a).',async()=>{await put(col,it);render()})});

/* investimentos */
const progress=()=>Math.max(0,sum(S.investments)-G.base);
function proj(){const r=Math.pow(1+G.rate/100,1/12)-1,st=G.start||ym(today),n=Math.max(1,Math.min(+G.months||1,480)),lab=[],pl=[],re=[];
 for(let i=0;i<=n;i++){const M=addM(st,i);lab.push(M.split('-').reverse().join('/'));pl.push(+(r?G.monthly*((Math.pow(1+r,i)-1)/r):G.monthly*i).toFixed(2));
  re.push(M<=ym(today)?Math.max(0,sum(S.investments.filter(x=>ym(x.date)<=M))-G.base):null)}
 return{lab,pl,re,fin:pl[n]}}
function calc(k,v){G[k]=parseFloat(v)||0;ls.set('cf_goal',G);drawCalc()}
function drawCalc(){const p=proj(),pc=G.target?progress()/G.target*100:0;
 mk('c2','line',{labels:p.lab,datasets:[{label:'Evolução real (aportes)',data:p.re,borderColor:css('--ac'),backgroundColor:css('--ac'),pointRadius:0,borderWidth:2,tension:.25},{label:'Projeção planejada',data:p.pl,borderColor:css('--mu'),borderDash:[5,4],pointRadius:0,borderWidth:2,tension:.25}]},
  {plugins:{legend:{position:'bottom',labels:{boxWidth:8,usePointStyle:true}}},interaction:{mode:'index',intersect:false},scales:{...gridO(),x:{grid:{display:false},ticks:{maxTicksLimit:8}}}});
 const f=$('#fin');if(f)f.textContent=fmt(p.fin);const b=$('#pgb');if(b)b.style.width=Math.min(pc,100)+'%';const t=$('#pgt');if(t)t.textContent=pc.toFixed(1).replace('.',',')+'%'}
V.inv=()=>{const tot=sum(S.investments),pc=G.target?progress()/G.target*100:0;
 const kp=(l,v,i,id)=>`<div class="card p-4"><div class="flex justify-between mu text-xs">${l}<i data-lucide="${i}" class="w-4 h-4"></i></div><div class="num text-2xl font-medium mt-2" ${id?`id="${id}"`:''}>${v}</div></div>`;
 S.after=drawCalc;
 const gi=(l,k,st)=>`<label class="f"><span>${l}</span><input type="number" step="${st}" min="0" class="inp num" value="${G[k]}" oninput="calc('${k}',this.value)"></label>`;
 return`<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">${kp('Total Aplicado',fmt(tot),'landmark')}${kp('Ativos em Carteira',S.investments.length,'wallet')}
 <div class="card p-4"><div class="flex justify-between mu text-xs">Progresso da Meta<i data-lucide="trending-up" class="w-4 h-4"></i></div><div class="num text-2xl font-medium mt-2" id="pgt">${pc.toFixed(1).replace('.',',')}%</div><div class="bar mt-3"><i id="pgb" style="width:${Math.min(pc,100)}%;background:var(--ac)"></i></div></div></div>
 <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4"><div class="card p-4"><h2 class="font-semibold mb-3">Calculadora de juros compostos</h2>
  ${gi('Meta (R$)','target',100)}${gi('Aporte mensal (R$)','monthly',50)}${gi('Rentabilidade (% a.a.)','rate',.1)}${gi('Prazo (meses)','months',1)}
  <div class="text-xs mu">Valor projetado no prazo</div><div class="num text-lg" id="fin"></div>
  <button class="btn btn-p mt-4 w-full justify-center" onclick="openGoal()"><i data-lucide="check"></i>Concluir meta</button></div>
  <div class="card p-4 lg:col-span-2"><h2 class="font-semibold mb-3">Evolução real vs. projeção planejada</h2><div style="height:340px"><canvas id="c2"></canvas></div></div></div>
 <div class="card mt-4 p-4"><h2 class="font-semibold mb-2">Histórico de metas concluídas</h2>${[...S.goalHistory].sort((a,b)=>b.completedAt.localeCompare(a.completedAt)).map(g=>`<div class="flex justify-between items-center py-2 border-b last:border-0" style="border-color:var(--bd)"><span>Concluída em <span class="num">${br(g.completedAt)}</span></span><span class="flex items-center gap-2"><span class="num">${fmt(g.amount)}</span><button class="ib" onclick="delItem('goalHistory','${g.id}')"><i data-lucide="trash-2"></i></button></span></div>`).join('')||'<p class="mu">Nenhuma meta concluída ainda.</p>'}</div>
 <div class="card mt-4"><div class="flex justify-between items-center p-4"><h2 class="font-semibold">Ativos</h2><button class="btn" onclick="openInv()"><i data-lucide="plus"></i>Novo ativo</button></div>
 <div class="ov"><table><thead><tr><th>Nome</th><th>Classe</th><th>Data</th><th class="text-right">Rentab. % a.a.</th><th class="text-right">Valor</th><th></th></tr></thead><tbody>
 ${S.investments.map(x=>`<tr><td>${esc(x.name)}</td><td class="mu">${esc(x.type)}</td><td class="num mu">${br(x.date)}</td><td class="num text-right">${(+x.rate).toFixed(2).replace('.',',')}%</td><td class="num text-right">${fmt(x.amount)}</td><td class="text-right whitespace-nowrap"><button class="ib" onclick="openInv('${x.id}')"><i data-lucide="pencil"></i></button><button class="ib" onclick="delItem('investments','${x.id}')"><i data-lucide="trash-2"></i></button></td></tr>`).join('')||'<tr><td colspan="6" class="mu text-center py-8">Nenhum ativo cadastrado.</td></tr>'}</tbody></table></div></div>`};
function openGoal(){modal(`${mh('Concluir meta')}<p class="mu text-xs mb-3">Serão registrados ${fmt(progress())} no histórico e um novo ciclo começa com o patrimônio atual como ponto de partida.</p>
 <form onsubmit="doGoal(event)"><label class="f"><span>Valor da nova meta (R$)</span><input name="t" type="number" min="1" step="100" class="inp num" required value="${G.target}"></label><div class="flex justify-end gap-2"><button type="button" class="btn" onclick="closeM()">Cancelar</button><button class="btn btn-p">Concluir e iniciar novo ciclo</button></div></form>`)}
const doGoal=safe(async e=>{e.preventDefault();await put('goalHistory',{id:uid(),amount:progress(),completedAt:today});G={...G,base:sum(S.investments),start:ym(today),target:parseFloat(new FormData(e.target).get('t'))};ls.set('cf_goal',G);closeM();render()});
function openInv(id){const x=S.investments.find(i=>i.id===id)||{name:'',type:TYPES[0],amount:'',date:today,rate:''};
 modal(`${mh(id?'Editar ativo':'Novo ativo')}<form onsubmit="saveInv(event,'${id||''}')"><label class="f"><span>Nome</span><input name="name" class="inp" maxlength="100" required value="${esc(x.name)}"></label>
 <div class="grid grid-cols-2 gap-3"><label class="f"><span>Classe do ativo</span><select name="type" class="inp">${opts(TYPES.map(t=>[t,t]),x.type)}</select></label><label class="f"><span>Data</span><input name="date" type="date" class="inp" required value="${x.date}"></label>
 <label class="f"><span>Valor (R$)</span><input name="amount" type="number" step="0.01" min="0" class="inp num" required value="${x.amount}"></label><label class="f"><span>Rentabilidade (% a.a.)</span><input name="rate" type="number" step="0.01" class="inp num" required value="${x.rate}"></label></div>
 <div class="flex justify-end gap-2"><button type="button" class="btn" onclick="closeM()">Cancelar</button><button class="btn btn-p">Salvar</button></div></form>`)}
const saveInv=safe(async(e,id)=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));await put('investments',{id:id||uid(),name:f.name.trim(),type:f.type,amount:parseFloat(f.amount),date:f.date,rate:parseFloat(f.rate)});closeM();render()});

/* relatórios */
const repRows=()=>{const f=S.f;return S.transactions.filter(x=>(!f.from||x.date>=f.from)&&(!f.to||x.date<=f.to)&&(f.type==='ALL'||x.type===f.type)&&(!f.tag||x.tagId===f.tag)&&accOk(x,f.acc)).sort((a,b)=>b.date.localeCompare(a.date))};
V.rep=()=>{const f=S.f;S.after=repDraw;
 return`<div class="card p-4 no-print"><div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
 <label class="f"><span>Data inicial</span><input type="date" class="inp" value="${f.from}" onchange="setF('from',this.value)"></label>
 <label class="f"><span>Data final</span><input type="date" class="inp" value="${f.to}" onchange="setF('to',this.value)"></label>
 <label class="f"><span>Tipo</span><select class="inp" onchange="setF('type',this.value)">${opts([['ALL','Todos'],['INCOME','Entradas'],['EXPENSE','Saídas']],f.type)}</select></label>
 <label class="f"><span>Categoria</span><select class="inp" onchange="setF('tag',this.value)">${opts([['','Todas'],...S.tags.map(t=>[t.id,t.name])],f.tag)}</select></label>
 <label class="f"><span>Conta</span><select class="inp" onchange="setF('acc',this.value)">${opts([['','Todas'],['__def','Conta padrão'],...S.accounts.map(a=>[a.id,a.name])],f.acc)}</select></label></div>
 <div class="flex flex-wrap gap-2 items-center"><button class="btn" onclick="$('#fcsv').click()"><i data-lucide="upload"></i>Importar CSV</button><button class="btn" onclick="expCsv()"><i data-lucide="download"></i>Exportar CSV</button><button class="btn" onclick="window.print()"><i data-lucide="printer"></i>Imprimir / Salvar PDF</button>
 <label class="mu text-xs flex items-center gap-2 ml-auto"><input type="checkbox" ${f.chart?'checked':''} onchange="setF('chart',this.checked)">Exibir gráfico</label></div></div><div id="rb" class="mt-4"></div>`};
function setF(k,v){S.f[k]=v;repDraw()}
function repDraw(){const r=repRows(),i=sum(r.filter(x=>x.type==='INCOME')),e=sum(r.filter(x=>x.type==='EXPENSE')),kp=(l,v,c)=>`<div class="card p-4"><div class="mu text-xs">${l}</div><div class="num text-xl mt-1" style="color:${c||'var(--tx)'}">${v}</div></div>`;
 $('#rb').innerHTML=`<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${kp('Entradas',fmt(i),'var(--ac)')}${kp('Saídas',fmt(e),'var(--rs)')}${kp('Resultado',fmt(i-e),i-e>=0?'var(--ac)':'var(--rs)')}${kp('Lançamentos',r.length)}</div>
 ${S.f.chart?'<div class="card p-4 mt-4"><div style="height:260px"><canvas id="c3"></canvas></div></div>':''}
 <div class="card mt-4 ov"><table><thead><tr><th>Data</th><th>Título</th><th>Categoria</th><th>Status</th><th class="text-right">Valor</th></tr></thead><tbody>${trs(r,false)}</tbody></table></div>`;
 if(S.f.chart){const ids=[...new Set(r.map(x=>x.tagId))];mk('c3','bar',{labels:ids.map(k=>tn(k).name),datasets:[{label:'Entradas',data:ids.map(k=>sum(r.filter(x=>x.tagId===k&&x.type==='INCOME'))),backgroundColor:'#10B981',borderRadius:4},{label:'Saídas',data:ids.map(k=>sum(r.filter(x=>x.tagId===k&&x.type==='EXPENSE'))),backgroundColor:'#EF4444',borderRadius:4}]},{plugins:{legend:{position:'bottom',labels:{boxWidth:8,usePointStyle:true}}},scales:gridO()})}ic()}
function expCsv(){const r=repRows();dlFile('controlfinance-relatorio.csv','titulo;valor;data;tipo;categoria;status;conta\n'+r.map(x=>[`"${x.title.replace(/"/g,'""')}"`,x.amount,x.date,x.type,`"${tn(x.tagId).name}"`,x.status,`"${accName(accOf(x))}"`].join(';')).join('\n'),'text/csv')}
$('#fcsv').addEventListener('change',safe(e=>startImport('csv',e)));

/* contas / carteiras */
function balances(){const m=new Map();S.accounts.forEach(a=>m.set(a.id,{a,bal:+a.initialBalance||0,pend:0,n:0}));
 const dflt={a:{id:'',name:'Conta padrão',kind:'Lançamentos sem conta',color:'#71717A',initialBalance:0},bal:0,pend:0,n:0};
 S.transactions.forEach(x=>{const r=m.get(accOf(x))||dflt,s=x.type==='INCOME'?1:-1;if(x.status==='PAID')r.bal+=s*x.amount;else r.pend+=s*x.amount;r.n++});
 const rows=[...m.values()];if(dflt.n||!rows.length)rows.unshift(dflt);return rows}
V.acc=()=>{const rows=balances(),tot=sum(rows,r=>r.bal),pd=sum(rows,r=>r.pend),x=S.accounts.find(a=>a.id===S.editAcc)||{name:'',kind:KINDS[0],color:'#10B981',initialBalance:''};
 const col=v=>v<0?'var(--rs)':'var(--tx)',kp=(l,v,s,c)=>`<div class="card p-4"><div class="mu text-xs">${l}</div><div class="num text-2xl font-medium mt-2" style="color:${c}">${v}</div><div class="text-xs mu mt-1">${s}</div></div>`;
 return`<div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><div class="card p-4 self-start"><h2 class="font-semibold mb-3">${S.editAcc?'Editar conta':'Nova conta'}</h2>
 <form onsubmit="saveAcc(event)"><label class="f"><span>Nome</span><input name="name" class="inp" maxlength="60" required value="${esc(x.name)}"></label>
 <label class="f"><span>Tipo</span><select name="kind" class="inp">${opts(KINDS.map(k=>[k,k]),x.kind)}</select></label>
 <label class="f"><span>Cor</span><input name="color" type="color" class="inp" style="padding:2px" value="${x.color}"></label>
 <label class="f"><span>Saldo inicial (R$)</span><input name="initialBalance" type="number" step="0.01" class="inp num" value="${x.initialBalance}"></label>
 <div class="flex gap-2"><button class="btn btn-p">Salvar</button>${S.editAcc?'<button type="button" class="btn" onclick="S.editAcc=null;render()">Cancelar</button>':''}</div></form></div>
 <div class="lg:col-span-2 flex flex-col gap-4"><div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${kp('Saldo consolidado',fmt(tot),rows.length+' conta(s), só lançamentos pagos',col(tot))}${kp('Pendentes (previsto)',(pd>=0?'+ ':'− ')+fmt(Math.abs(pd)),'Entradas menos saídas ainda não pagas','var(--tx)')}</div>
 <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${rows.map(r=>`<div class="card p-4"><div class="flex justify-between items-start"><div class="flex items-center gap-3"><span class="inline-block w-3 h-3 rounded-full" style="background:${r.a.color}"></span><div><div class="font-medium">${esc(r.a.name)}</div><div class="text-xs mu">${esc(r.a.kind)} · ${r.n} lançamentos</div></div></div>${r.a.id?`<div class="whitespace-nowrap"><button class="ib" onclick="S.editAcc='${r.a.id}';render()"><i data-lucide="pencil"></i></button><button class="ib" onclick="delItem('accounts','${r.a.id}')"><i data-lucide="trash-2"></i></button></div>`:''}</div><div class="num text-xl mt-3" style="color:${col(r.bal)}">${fmt(r.bal)}</div><div class="num text-xs mu mt-1">Pendentes: ${r.pend>=0?'+':'−'} ${fmt(Math.abs(r.pend))}</div></div>`).join('')}</div></div></div>`};
const saveAcc=safe(async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));await put('accounts',{id:S.editAcc||uid(),name:f.name,kind:f.kind,color:f.color,initialBalance:parseFloat(f.initialBalance)||0});S.editAcc=null;render()});

/* caixinhas / metas de curto e médio prazo */
const bpct=b=>Math.min(100,b.saved/b.target*100);
function boxInfo(b){const falta=Math.max(0,b.target-b.saved);if(falta<=0)return'<span style="color:var(--ac)">Meta atingida</span>';
 if(!b.deadline)return`Faltam ${fmt(falta)}`;const d=dd({date:b.deadline});
 if(d<0)return`<span style="color:var(--rs)">Prazo vencido há ${-d}d</span> · faltam ${fmt(falta)}`;
 const m=Math.max(1,Math.ceil(d/30));return`Faltam ${fmt(falta)} · ${fmt(falta/m)} por mês (${m} ${m>1?'meses':'mês'})`}
V.box=()=>{const tot=sum(S.boxes,b=>b.saved),goal=sum(S.boxes,b=>b.target),pc=goal?Math.min(100,tot/goal*100):0,x=S.boxes.find(b=>b.id===S.editBox)||{name:'',target:'',saved:'',deadline:'',color:'#6366F1'};
 const kp=(l,v,s)=>`<div class="card p-4"><div class="mu text-xs">${l}</div><div class="num text-2xl font-medium mt-2">${v}</div><div class="text-xs mu mt-1">${s}</div></div>`;
 return`<div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><div class="card p-4 self-start"><h2 class="font-semibold mb-3">${S.editBox?'Editar caixinha':'Nova caixinha'}</h2>
 <form onsubmit="saveBox(event)"><label class="f"><span>Nome</span><input name="name" class="inp" maxlength="60" required placeholder="Ex.: Reserva de Emergência" value="${esc(x.name)}"></label>
 <label class="f"><span>Valor alvo (R$)</span><input name="target" type="number" step="0.01" min="0.01" required class="inp num" value="${x.target}"></label>
 <label class="f"><span>Valor já guardado (R$)</span><input name="saved" type="number" step="0.01" min="0" class="inp num" value="${x.saved}"></label>
 <label class="f"><span>Prazo (opcional)</span><input name="deadline" type="date" class="inp" value="${x.deadline||''}"></label>
 <label class="f"><span>Cor</span><input name="color" type="color" class="inp" style="padding:2px" value="${x.color}"></label>
 <div class="flex gap-2"><button class="btn btn-p">Salvar</button>${S.editBox?'<button type="button" class="btn" onclick="S.editBox=null;render()">Cancelar</button>':''}</div></form></div>
 <div class="lg:col-span-2 flex flex-col gap-4"><div class="grid grid-cols-1 sm:grid-cols-3 gap-4">${kp('Total guardado',fmt(tot),S.boxes.length+' caixinha(s)')}${kp('Soma das metas',fmt(goal),'Valor alvo somado')}
 <div class="card p-4"><div class="mu text-xs">Progresso geral</div><div class="num text-2xl font-medium mt-2">${pc.toFixed(0)}%</div><div class="bar mt-3"><i style="width:${pc}%;background:var(--ac)"></i></div></div></div>
 <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${S.boxes.map(b=>{const p=bpct(b),done=b.saved>=b.target;
 return`<div class="card p-4"><div class="flex justify-between items-start"><div class="flex items-center gap-3"><span class="inline-block w-3 h-3 rounded-full" style="background:${b.color}"></span><div><div class="font-medium">${esc(b.name)}</div><div class="text-xs mu">${b.deadline?'Prazo '+br(b.deadline):'Sem prazo'}</div></div></div><div class="whitespace-nowrap"><button class="ib" onclick="S.editBox='${b.id}';render()"><i data-lucide="pencil"></i></button><button class="ib" onclick="delItem('boxes','${b.id}')"><i data-lucide="trash-2"></i></button></div></div>
 <div class="flex justify-between items-end mt-3"><div class="num text-xl">${fmt(b.saved)}</div><div class="num text-xs mu">de ${fmt(b.target)} · ${p.toFixed(0)}%</div></div>
 <div class="bar my-3"><i style="width:${p}%;background:${done?'var(--ac)':b.color}"></i></div><div class="text-xs mu mb-3">${boxInfo(b)}</div>
 <div class="flex gap-2"><button class="btn flex-1 justify-center" onclick="openBox('${b.id}','IN')"><i data-lucide="plus"></i>Guardar</button><button class="btn flex-1 justify-center" onclick="openBox('${b.id}','OUT')" ${b.saved<=0?'disabled':''}><i data-lucide="minus"></i>Resgatar</button></div></div>`}).join('')||'<p class="mu">Crie sua primeira caixinha para acompanhar uma meta de curto ou médio prazo.</p>'}</div></div></div>`};
const saveBox=safe(async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),target=parseFloat(f.target),saved=parseFloat(f.saved)||0;
 if(!(target>0))throw new Error('Informe um valor alvo maior que zero.');if(saved<0)throw new Error('O valor guardado não pode ser negativo.');
 await put('boxes',{id:S.editBox||uid(),name:f.name,target,saved,deadline:f.deadline||'',color:f.color});S.editBox=null;render()});
function openBox(id,dir){const b=S.boxes.find(x=>x.id===id);if(!b)return;const inn=dir==='IN',falta=Math.max(0,b.target-b.saved);
 modal(`${mh((inn?'Guardar em ':'Resgatar de ')+esc(b.name))}<div class="text-xs mu mb-3">Guardado: ${fmt(b.saved)} · Meta: ${fmt(b.target)}${inn&&falta>0?' · Faltam '+fmt(falta):''}</div>
 <form onsubmit="saveMove(event,'${id}','${dir}')" onchange="mvUI(this)"><label class="f"><span>Valor (R$)</span><input name="amount" type="number" step="0.01" min="0.01" ${inn?'':'max="'+b.saved+'"'} required class="inp num"></label>
 <label class="mu text-xs flex items-center gap-2 mb-3"><input type="checkbox" name="record" checked>Registrar como movimentação</label>
 <div id="mvAcc"><label class="f"><span>Conta</span><select name="accountId" class="inp">${opts([['','Conta padrão'],...S.accounts.map(a=>[a.id,a.name])],'')}</select></label>
 <p class="mu text-xs mb-3">${inn?'Lança uma saída':'Lança uma entrada'} na conta, na categoria Caixinhas. Esses lançamentos mudam o saldo da conta, mas não entram em Receitas e Despesas da Visão Geral.</p></div>
 <p class="mu text-xs mb-3 hidden" id="mvNo">Só o valor da caixinha é atualizado: nenhuma transação é criada e os saldos das contas não mudam.</p>
 <div class="flex justify-end gap-2"><button type="button" class="btn" onclick="closeM()">Cancelar</button><button class="btn btn-p">${inn?'Guardar':'Resgatar'}</button></div></form>`)}
function mvUI(f){if(!f.elements.record)return;const r=f.elements.record.checked;$('#mvAcc').classList.toggle('hidden',!r);$('#mvNo').classList.toggle('hidden',r)}
const saveMove=safe(async(e,id,dir)=>{e.preventDefault();const b=S.boxes.find(x=>x.id===id);if(!b)return closeM();const f=new FormData(e.target),inn=dir==='IN',amt=Math.round(parseFloat(f.get('amount'))*100)/100;
 if(!(amt>0))throw new Error('Informe um valor maior que zero.');
 if(!inn&&amt>b.saved+0.0001)throw new Error('O valor é maior que o guardado na caixinha.');
 const ops=[{col:'boxes',o:{...b,saved:Math.round((b.saved+(inn?amt:-amt))*100)/100}}];let txId='';
 if(f.get('record')){let tag=S.tags.find(t=>t.name.trim().toLowerCase()==='caixinhas');if(!tag){tag={id:uid(),name:'Caixinhas',color:'#6366F1',budget:0};ops.unshift({col:'tags',o:tag})}
  txId=uid();ops.push({col:'transactions',o:{id:txId,title:'Caixinha '+b.name+': '+(inn?'guardar':'resgatar'),amount:amt,date:today,type:inn?'EXPENSE':'INCOME',tagId:tag.id,status:'PAID',accountId:f.get('accountId')||'',boxId:b.id}})}
 const before={...b};await putOps(ops);closeM();render();
 undoToast((inn?'Guardado ':'Resgatado ')+fmt(amt)+(txId?' e movimentação registrada.':'.'),async()=>{await putOps([{col:'boxes',o:before}]);if(txId)await rmMany('transactions',[txId]);render()})});

/* categorias */
V.cat=()=>{const x=S.tags.find(t=>t.id===S.editTag)||{name:'',color:'#10B981',budget:''};
 return`<div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><div class="card p-4 self-start"><h2 class="font-semibold mb-3">${S.editTag?'Editar categoria':'Nova categoria'}</h2>
 <form onsubmit="saveTag(event)"><label class="f"><span>Nome</span><input name="name" class="inp" maxlength="60" required value="${esc(x.name)}"></label>
 <label class="f"><span>Cor</span><input name="color" type="color" class="inp" style="padding:2px" value="${x.color}"></label>
 <label class="f"><span>Teto de gasto mensal (R$)</span><input name="budget" type="number" min="0" step="10" class="inp num" value="${x.budget}"></label>
 <div class="flex gap-2"><button class="btn btn-p">Salvar</button>${S.editTag?'<button type="button" class="btn" onclick="S.editTag=null;render()">Cancelar</button>':''}</div></form></div>
 <div class="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">${S.tags.map(t=>`<div class="card p-4 flex justify-between items-center"><div class="flex items-center gap-3"><span class="inline-block w-3 h-3 rounded-full" style="background:${t.color}"></span><div><div class="font-medium">${esc(t.name)}</div><div class="num text-xs mu">${t.budget>0?'Teto '+fmt(t.budget):'Sem teto'}</div></div></div><div><button class="ib" onclick="S.editTag='${t.id}';render()"><i data-lucide="pencil"></i></button><button class="ib" onclick="delItem('tags','${t.id}')"><i data-lucide="trash-2"></i></button></div></div>`).join('')||'<p class="mu">Crie sua primeira categoria.</p>'}</div></div>`};
const saveTag=safe(async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));await put('tags',{id:S.editTag||uid(),name:f.name.trim(),color:f.color,budget:parseFloat(f.budget)||0});S.editTag=null;render()});

/* configurações */
V.cfg=()=>{const pw=FB&&S.user&&!S.demo&&(S.user.providerData||[]).some(p=>p.providerId==='password'),sec=(t,b)=>`<div class="card p-4"><h2 class="font-semibold mb-3">${t}</h2>${b}</div>`,dk=document.documentElement.dataset.theme==='dark';
 return`<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 max-w-4xl">
 ${sec('Aparência',`<div class="flex justify-between items-center"><span class="mu">Tema da interface</span><button class="btn" onclick="theme('${dk?'light':'dark'}')"><i data-lucide="${dk?'sun':'moon'}"></i>${dk?'Usar modo claro':'Usar modo escuro'}</button></div>`)}
 ${pw?sec('Conta',`<form onsubmit="updAcc(event)"><label class="f"><span>Novo e-mail</span><input name="email" type="email" class="inp" value="${esc(S.user.email)}"></label><label class="f"><span>Nova senha</span><input name="pw" type="password" minlength="6" class="inp" placeholder="Deixe em branco para manter"></label><button class="btn btn-p">Atualizar conta</button></form>`):''}
 ${sec('Backup e restauração',`<div class="flex flex-wrap gap-2"><button class="btn" onclick="expJson()"><i data-lucide="download"></i>Exportar JSON</button><button class="btn" onclick="$('#fjson').click()"><i data-lucide="upload"></i>Importar e mesclar JSON</button></div>`)}
 ${sec('Sessão',`<button class="btn btn-d" onclick="logout()"><i data-lucide="log-out"></i>Sair</button>`)}</div>`};
const updAcc=safe(async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 if(f.email&&f.email!==S.user.email)await FB.m.updateEmail(S.user,f.email);if(f.pw)await FB.m.updatePassword(S.user,f.pw);toast('Conta atualizada')});
function expJson(){const o={};COLS.forEach(c=>o[c]=S[c]);dlFile('controlfinance-backup-'+today+'.json',JSON.stringify(o,null,2),'application/json')}
$('#fjson').addEventListener('change',safe(e=>startImport('json',e)));

/* ---------- importação segura: verificador, confirmação e controle de arquivo repetido ---------- */
const LBLC={tags:'Categorias',transactions:'Transações',investments:'Investimentos',goalHistory:'Metas concluídas',accounts:'Contas',boxes:'Caixinhas'};
const JOK={tags:o=>String(o?.name||'').trim(),transactions:o=>String(o?.title||'').trim()&&Number.isFinite(parseFloat(o?.amount)),investments:o=>String(o?.name||'').trim()&&Number.isFinite(parseFloat(o?.amount)),goalHistory:o=>Number.isFinite(parseFloat(o?.amount)),accounts:o=>String(o?.name||'').trim(),boxes:o=>String(o?.name||'').trim()&&parseFloat(o?.target)>0};
let PI=null;
async function sha256(t){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
 catch{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return'h'+(h>>>0).toString(16)+'x'+t.length}}
function planJson(text){let o;try{o=JSON.parse(text)}catch{return{error:'Arquivo inválido: não é um JSON legível.'}}
 if(!o||typeof o!=='object'||Array.isArray(o))return{error:'Arquivo inválido: esperado um backup do ControlFinance.'};
 const cols=COLS.filter(c=>Array.isArray(o[c]));if(!cols.length)return{error:'Arquivo não reconhecido: nenhuma coleção do ControlFinance foi encontrada.'};
 const items=[],stats=[];let news=0,old=0,bad=0;
 for(const c of cols){let n=0,e=0,b=0;for(const it of o[c]){if(!JOK[c](it)){b++;continue}const k=clean(c,it);S[c].some(x=>x.id===k.id)?e++:n++;items.push([c,it])}stats.push({c,n,e,b});news+=n;old+=e;bad+=b}
 return{kind:'json',items,stats,news,old,bad,total:news+old}}
function planCsv(text){const L=text.split(/\r?\n/).filter(x=>x.trim());if(!L.length)return{error:'Arquivo vazio.'};
 const d=L[0].includes(';')?';':',',rows=[];let bad=0;
 for(const ln of L.slice(/titulo|title/i.test(L[0])?1:0)){const p=ln.split(d).map(s=>s.replace(/^"|"$/g,'').trim()),a=parseFloat(String(p[1]).replace(',','.'));
  if(p.length<4||!p[0]||Number.isNaN(a)||!/^\d{4}-\d{2}-\d{2}$/.test(p[2])){bad++;continue}
  rows.push({title:p[0],amount:Math.abs(a),date:p[2],type:/^(INCOME|ENTRADA|RECEITA)$/i.test(p[3])?'INCOME':'EXPENSE',cat:p[4]||'',status:p[5]==='PENDING'?'PENDING':'PAID',acc:p[6]||''})}
 if(!rows.length)return{error:'Nenhuma linha válida. Formato esperado: titulo;valor;data;tipo;categoria;status;conta'};
 const pool=new Map(),key=r=>[r.title.toLowerCase(),r.date,(+r.amount).toFixed(2),r.type].join('|');
 S.transactions.forEach(x=>pool.set(key(x),(pool.get(key(x))||0)+1));
 rows.forEach(r=>{const k=key(r),n=pool.get(k)||0;if(n>0){r.dup=true;pool.set(k,n-1)}});
 const dup=rows.filter(r=>r.dup).length;return{kind:'csv',rows,bad,dup,news:rows.length-dup,total:rows.length}}
async function startImport(kind,e){const f=e.target.files[0];e.target.value='';if(!f)return;
 const text=await f.text(),hash=await sha256(text),plan=kind==='json'?planJson(text):planCsv(text);
 if(plan.error)return toast(plan.error);
 const prev=S.imports.find(i=>i.id===hash);
 if(!prev&&plan.news>0)return runImport(plan,hash,f.name||'arquivo',true);
 showImportModal(plan,hash,f.name||'arquivo',prev,text.length)}
function showImportModal(plan,hash,name,prev,len){PI={plan,hash,name};const js=plan.kind==='json';
 const rows=js?plan.stats.map(s=>`<tr><td>${LBLC[s.c]}</td><td class="num text-right">${s.n}</td><td class="num text-right">${s.e}</td><td class="num text-right">${s.b}</td></tr>`).join(''):`<tr><td>Transações</td><td class="num text-right">${plan.news}</td><td class="num text-right">${plan.dup}</td><td class="num text-right">${plan.bad}</td></tr>`;
 modal(`${mh('Verificação do arquivo')}<div class="text-xs mu mb-3 break-all">${esc(name)} · ${(len/1024).toFixed(1)} KB · SHA-256 ${esc(hash.slice(0,12))}</div>
 <div class="card p-3 mb-3 text-xs" ${prev?'style="border-color:var(--rs)"':''}>${prev?`<b>Este arquivo já foi importado</b> em ${new Date(prev.importedAt).toLocaleString('pt-BR')} (${prev.count} registros, ${prev.times} vez(es)). Importar de novo pode ${js?'sobrescrever alterações feitas depois':'duplicar lançamentos'}.`:`Nenhum registro novo: o conteúdo deste arquivo já está nos seus dados.`}</div>
 <table><thead><tr><th></th><th class="text-right">Novos</th><th class="text-right">${js?'Já existem':'Duplicados'}</th><th class="text-right">Ignorados</th></tr></thead><tbody>${rows}</tbody></table>
 ${js?'':'<label class="mu text-xs flex items-center gap-2 mt-3"><input type="checkbox" id="impDup" checked>Ignorar linhas duplicadas (recomendado)</label>'}
 <label class="mu text-xs flex items-center gap-2 mt-3"><input type="checkbox" id="impOk" onchange="$('#impGo').disabled=!this.checked">Entendo e quero importar este arquivo novamente</label>
 <div class="flex justify-end gap-2 mt-4"><button class="btn" onclick="closeM()">Cancelar</button><button class="btn btn-p" id="impGo" disabled onclick="confirmImport()">Importar</button></div>`)}
function confirmImport(){if(!PI||$('#impGo').disabled)return;const{plan,hash,name}=PI,skip=$('#impDup')?$('#impDup').checked:true;PI=null;closeM();return runImport(plan,hash,name,skip)}
const runImport=safe(async(plan,hash,name,skipDup=true)=>{let n=0,bad=0;
 if(plan.kind==='json'){for(const[c,it]of plan.items){try{await put(c,it);n++}catch{bad++}}}
 else for(const r of plan.rows){if(skipDup&&r.dup)continue;try{let tag=S.tags.find(x=>x.name.toLowerCase()===r.cat.toLowerCase());
  if(!tag&&r.cat){tag={id:uid(),name:r.cat,color:'#71717A',budget:0};await put('tags',tag)}
  await put('transactions',{id:uid(),title:r.title,amount:r.amount,date:r.date,type:r.type,tagId:tag?.id||'',status:r.status,accountId:S.accounts.find(a=>a.name.toLowerCase()===r.acc.toLowerCase())?.id||''});n++}catch{bad++}}
 if(n>0)await logImport(hash,name,plan.kind,n);
 toast(n+' registros importados'+(plan.dup&&skipDup?`, ${plan.dup} duplicados ignorados`:'')+(plan.bad?`, ${plan.bad} linhas inválidas ignoradas`:'')+(bad?`, ${bad} recusados`:''));render()});
async function logImport(hash,name,kind,count){const prev=S.imports.find(i=>i.id===hash),rec={id:hash,name,kind,count,times:(prev?.times||0)+1,importedAt:new Date().toISOString()};
 try{await put('imports',rec)}catch{const r=clean('imports',rec),i=S.imports.findIndex(x=>x.id===hash);i<0?S.imports.push(r):S.imports[i]=r}}

/* ---------- Info dos módulos ---------- */
const INFO={
dash:{t:'Visão Geral',i:'Painel do mês selecionado: resume entradas e saídas, mostra para onde o dinheiro foi e destaca o que está pendente.',f:[
['Cartões de resumo','Saldo do Mês (receitas menos despesas, incluindo pendentes), Receitas, Despesas e Patrimônio Investido (soma da carteira). Movimentações de caixinhas não entram em Receitas e Despesas. A linha abaixo de cada valor compara com o mês anterior.'],
['Gráfico por categoria','Distribui as despesas do mês por categoria. Os botões Rosca e Barras alternam o formato.'],
['Maiores gastos do mês','As 5 maiores despesas do mês.'],
['Despesas recorrentes','Despesas com o mesmo título em 2 ou mais meses diferentes, com o valor mais recente (até 6 itens).'],
['Limites de orçamento','Compara o gasto do mês com o teto de cada categoria (definido em Categorias). A barra fica vermelha a partir de 90%.'],
['Tabela de transações','Lista o mês escolhido no seletor de mês. A busca filtra pelo título. Cada linha tem os botões de editar e excluir.'],
['Filtro por conta','Quando há contas cadastradas, o seletor Conta, no topo, filtra a Visão Geral por conta: cartões Saldo, Receitas e Despesas, gráfico, maiores gastos, recorrentes, orçamentos e tabela. Patrimônio Investido não muda. A opção Conta padrão mostra os lançamentos sem conta. O Saldo do Mês filtrado é a movimentação do mês naquela conta; o saldo total de cada conta fica em Contas.'],
['Botão Pendentes','Mostra só as transações pendentes do mês, da data mais antiga para a mais recente. Um ponto vermelho indica que alguma já venceu.'],
['Indicadores de vencimento','Em transações pendentes: Vence hoje ou Vence em Nd (até 3 dias, em âmbar) e Vencida há Nd (em vermelho). Para receitas: Receber hoje, Receber em Nd e Atrasada há Nd.'],
['Nova Transação','Botão do topo. Informe título (até 120 caracteres), valor, data, tipo (entrada ou saída), status (pago ou pendente), categoria e conta.'],
['Recorrência e parcelamento','No formulário, o campo Repetição cria vários lançamentos de uma vez: Recorrente mensal (de 1 a 24 meses) repete o mesmo valor todo mês; Parcelado (de 2 a 48 parcelas) divide o total ou repete o valor de cada parcela. O dia do mês é mantido (ajustado ao último dia em meses mais curtos). O primeiro lançamento usa o status escolhido; os seguintes ficam pendentes, e os de data já passada herdam o status escolhido. Uma prévia mostra o que será criado. A tabela identifica cada um como Parcela 2/6 ou Recorrente 3/12.'],
['Editar e excluir séries','Editar altera só o lançamento aberto; marcando Aplicar às próximas ocorrências, título, valor, categoria, conta e tipo mudam também nos seguintes (datas e status não). Ao excluir um item de série, escolha entre somente este, este e os próximos, ou toda a série. Tudo pode ser desfeito pela barra Desfazer.'],
['Desfazer exclusão','Ao excluir, uma barra aparece por 6 segundos com o botão Desfazer, que restaura o item.']]},
box:{t:'Caixinhas',i:'Metas de curto e médio prazo (reserva de emergência, IPVA e seguro, viagem). Cada caixinha tem um valor alvo e mostra quanto já foi guardado.',f:[
['Nova caixinha e edição','Nome (até 60 caracteres), valor alvo, valor já guardado, prazo opcional e cor. Editar o valor guardado ajusta o saldo da caixinha manualmente, sem criar movimentação.'],
['Cartões de resumo','Total guardado em todas as caixinhas, soma das metas e progresso geral.'],
['Barra de progresso','Percentual guardado em relação ao alvo. Ao atingir o alvo, a caixinha mostra Meta atingida.'],
['Prazo','Mostra a data, quanto falta e uma sugestão de valor por mês até o prazo (calculada em meses de 30 dias). Passada a data sem atingir o alvo, aparece Prazo vencido.'],
['Guardar','Soma o valor informado ao que está guardado. Pode ultrapassar o alvo.'],
['Resgatar','Subtrai o valor informado. Não é possível resgatar mais do que está guardado.'],
['Registrar como movimentação','Marcado (padrão): cria um lançamento pago na conta escolhida, na categoria Caixinhas (criada se não existir): saída ao guardar e entrada ao resgatar. Isso altera o saldo da conta e aparece na tabela com a etiqueta Caixinha, mas não entra em Receitas e Despesas da Visão Geral, pois é transferência, não gasto. Desmarcado: só o valor da caixinha muda, sem transação.'],
['Desfazer','Depois de guardar, resgatar ou excluir, a barra Desfazer por 6 segundos restaura a caixinha e remove a movimentação criada.'],
['Excluir caixinha','Remove a caixinha. Lançamentos já registrados permanecem nas contas.'],
['Backup','As caixinhas entram no backup JSON e na importação.']]},
acc:{t:'Contas',i:'Contas e carteiras onde o dinheiro está. Cada transação pode ser vinculada a uma conta.',f:[
['Nova conta e edição','Nome, tipo (Conta Corrente, Carteira, Corretora, Cartão de Crédito ou Outra), cor e saldo inicial. O saldo inicial aceita valor negativo, útil para cartão de crédito.'],
['Saldo de cada conta','Saldo inicial mais entradas pagas menos saídas pagas. Lançamentos pendentes não entram no saldo; aparecem em Pendentes.'],
['Saldo consolidado','Soma dos saldos de todas as contas, considerando só lançamentos pagos.'],
['Pendentes (previsto)','Entradas menos saídas que ainda não foram pagas, somando todas as contas.'],
['Conta padrão','Transações sem conta (por exemplo, as criadas antes deste recurso) são tratadas como Conta padrão. Ela aparece sozinha e não precisa de cadastro.'],
['Excluir conta','Os lançamentos dela passam para a Conta padrão. Use Desfazer para restaurar a conta e os vínculos.'],
['Limite atual','Ainda não há transferência entre contas: para mover dinheiro, registre uma saída em uma conta e uma entrada em outra.']]},
proj:{t:'Projeção de Caixa',i:'Estima o saldo do mês atual e dos próximos 3 ou 6 meses, para antecipar meses de aperto antes que aconteçam.',f:[
['Saldo atual','Saldos iniciais das contas mais todos os lançamentos já pagos (entradas somam, saídas subtraem).'],
['Horizonte','Os botões 3 meses e 6 meses definem quantos meses depois do atual entram na projeção. O mês atual mostra só o que ainda falta acontecer.'],
['Lançamentos agendados','Soma os lançamentos pendentes de cada mês: parcelas, recorrências, contas a pagar e a receber. Pendências atrasadas entram no mês atual.'],
['Estimar pelo histórico','Quando ligado, lançamentos avulsos que se repetiram em 2 dos últimos 3 meses (como aluguel e salário) são projetados pela média nos meses em que ainda não foram lançados. Parcelas e recorrências cadastradas não são estimadas, pois já têm fim definido. Valores estimados aparecem como est. na tabela.'],
['Conta','O seletor de conta restringe a projeção a uma conta, a Conta padrão ou todas. Esse filtro é independente do filtro da Visão Geral.'],
['Cartões e gráfico','Saldo atual, saldo no fim do período e menor saldo projetado. O gráfico mostra barras de entradas e saídas e a linha do saldo projetado, que fica vermelha quando passa de zero para negativo.'],
['Tabela e alerta','Mostra entradas, saídas, resultado e saldo projetado de cada mês. Meses negativos recebem a etiqueta Negativo e um aviso lista os meses e valores.'],
['Detalhamento do mês','Clique em um mês da tabela para ver os lançamentos agendados e as estimativas que compõem aquele mês. Clique de novo para fechar.'],
['Limites','É uma estimativa: não prevê mudança de valores nem lançamentos ainda não cadastrados, e as recorrências existem só até o fim da série cadastrada.']]},
inv:{t:'Investimentos',i:'Acompanha a carteira e o progresso rumo a uma meta, com projeção de juros compostos.',f:[
['Total Aplicado e Ativos em Carteira','Soma dos valores e quantidade de ativos cadastrados.'],
['Progresso da Meta','Quanto já foi aplicado no ciclo atual em relação à meta. Depois de concluir uma meta, o ciclo recomeça do zero a partir do patrimônio daquele momento.'],
['Calculadora de juros compostos','Informe meta, aporte mensal, rentabilidade (% a.a.) e prazo (meses). Mostra o valor projetado no prazo e atualiza o gráfico a cada alteração. Esses parâmetros ficam salvos neste navegador.'],
['Gráfico','Compara a Evolução real (aportes cadastrados, mês a mês) com a Projeção planejada (aporte mensal com a rentabilidade informada).'],
['Concluir meta','Registra o valor alcançado no Histórico, pede a nova meta e inicia um novo ciclo.'],
['Histórico de metas concluídas','Lista as metas já concluídas, com data e valor. Cada registro pode ser excluído (com Desfazer).'],
['Tabela de ativos','Cadastro de ativos: nome (até 100 caracteres), classe, data, rentabilidade % a.a. e valor. Permite incluir, editar e excluir.']]},
rep:{t:'Relatórios',i:'Análise de lançamentos por período, tipo, categoria e conta, com exportação, importação e impressão.',f:[
['Filtros','Data inicial e final, tipo (todos, entradas ou saídas), categoria e conta. Tudo é recalculado ao mudar um filtro.'],
['Resumo','Total de entradas, saídas, resultado (entradas menos saídas) e quantidade de lançamentos do filtro.'],
['Gráfico','Barras de entradas e saídas por categoria. A caixa Exibir gráfico o oculta, útil antes de imprimir.'],
['Tabela','Lista os lançamentos que passam pelos filtros, mais recentes primeiro.'],
['Exportar CSV','Baixa os lançamentos filtrados com as colunas titulo;valor;data;tipo;categoria;status;conta.'],
['Importar CSV','Aceita o mesmo formato (a coluna conta é opcional; os tipos receita, entrada e income viram entrada). Linhas inválidas são ignoradas e linhas iguais a lançamentos existentes (título, data, valor e tipo) são ignoradas por padrão. Categorias novas são criadas.'],
['Proteção contra importação repetida','O mesmo arquivo só é importado uma vez. Ao escolher um arquivo já importado, abre-se uma verificação com o resumo (novos, duplicados e ignorados) e é preciso confirmar para importar de novo.'],
['Imprimir / Salvar PDF','Abre a impressão do navegador com layout próprio: menus e botões somem e ficam resumo, gráfico e tabela.']]},
cat:{t:'Categorias',i:'Classificam as transações e definem o teto de gasto mensal.',f:[
['Nova categoria e edição','Nome (até 60 caracteres), cor e teto de gasto mensal. Teto zero significa sem limite.'],
['Orçamento','Categorias com teto aparecem em Limites de orçamento, na Visão Geral, com o quanto já foi gasto no mês.'],
['Excluir categoria','As transações dela ficam como Sem categoria. Use Desfazer para restaurar a categoria e os vínculos.'],
['Categorias criadas por importação','Ao importar um CSV, categorias que não existem são criadas com cor padrão e sem teto.']]},
cfg:{t:'Configurações',i:'Preferências, conta de acesso, backup e sessão.',f:[
['Aparência','Alterna entre modo escuro e claro. A escolha fica salva neste navegador.'],
['Conta','Aparece para quem entrou com e-mail e senha: permite trocar o e-mail e a senha. O Firebase pode pedir um login recente para confirmar a troca.'],
['Exportar JSON','Baixa um backup com categorias, transações, investimentos, contas e histórico de metas.'],
['Importar e mesclar JSON','Antes de importar, o arquivo é verificado (formato e quantidade de registros novos, já existentes e ignorados). A mescla usa o ID de cada registro: os existentes são atualizados e os novos criados; nada é apagado. O mesmo arquivo só pode ser importado uma vez; para repetir, é preciso confirmar na tela de verificação.'],
['Sair','Encerra a sessão. No Modo Demonstrativo, descarta os dados fictícios da memória.'],
['Modo Demonstrativo','Usa dados fictícios apenas na memória: nada é lido nem gravado no Firestore, e tudo some ao sair ou recarregar a página.']]}};
function openInfo(){const m=INFO[S.view];modal(`${mh('Como funciona: '+m.t)}<p class="mu text-xs mb-3">${esc(m.i)}</p>${m.f.map(([a,b])=>`<div class="py-2 border-b last:border-0" style="border-color:var(--bd)"><div class="font-medium">${esc(a)}</div><div class="mu text-xs mt-0.5">${esc(b)}</div></div>`).join('')}`,'max-w-2xl')}

/* ---------- início ---------- */
const th=ls.get('cf_theme','dark');document.documentElement.dataset.theme=th;
/* Handlers usados nos atributos inline do HTML (modulos nao criam globais) */
Object.assign(window,{$,S,render,drawTable,authDo,startDemo,go,openTx,saveTx,delItem,closeM,theme,openGoal,doGoal,openInv,saveInv,calc,setF,expCsv,saveTag,saveAcc,saveBox,openBox,mvUI,saveMove,undoLast,confirmImport,openInfo,setPj,repUI,delSeries,updAcc,expJson,logout});
ic();initAuth();
