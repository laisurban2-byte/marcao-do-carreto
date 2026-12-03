import {compactar,enviar} from './imagens-firebase.js';
import {auth,db} from './firebase-base.js';
import {signInAnonymously} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {doc,setDoc,getDoc,serverTimestamp,getDocFromServer} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const el=id=>document.getElementById(id), fmt=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const user=async()=>{await auth.authStateReady();return auth.currentUser|| (await signInAnonymously(auth)).user};
el('rota-btn').textContent='Consultar rota no Google Maps';el('rota-status').textContent='Consulte a rota e informe os quilômetros manualmente. O administrador conferirá a distância.';el('rota-btn').onclick=()=>{const origem=el('origem').value.trim(),destino=el('destino').value.trim();if(!origem||!destino){el('rota-status').textContent='Preencha os dois endereços.';return;}const url=new URL('https://www.google.com/maps/dir/');url.search=new URLSearchParams({api:'1',origin:origem,destination:destino,travelmode:'driving'}).toString();window.open(url.toString(),'_blank','noopener,noreferrer');el('rota-status').textContent='Confira a distância no Maps e digite os km aqui.';};
el('aplicar-cupom').onclick=async()=>{try{const c=el('cupom').value.trim().toUpperCase();const snap=await getDoc(doc(db,'cupons',c));const p=snap.data();descontoCupom=p?.ativo&&calc(true)>p.minimoExclusivo?Number(p.desconto):0;el('cupom-status').textContent=descontoCupom?'Desconto estimado aplicado.':'Cupom indisponível ou valor insuficiente.';calc()}catch(e){el('cupom-status').textContent='Não foi possível consultar o cupom.'}};
el('cupom').oninput=()=>{descontoCupom=0;calc()};
el('form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const files=[...el('fotos').files];if(files.length>5)throw Error('Até cinco fotos.');const imgs=[];for(const f of files)imgs.push(await compactar(f));const u=await user(),id=crypto.randomUUID();const p={owner:u.uid,cliente:el('nome').value,telefone:el('tel').value,origem:el('origem').value,destino:el('destino').value,itens:el('itens').value,veiculo:+el('v').value,km:+el('km').value,montagem:el('mont').checked,desmontagem:el('des').checked,ajudantes:+el('aj').value,escadas:+el('esc').value,inicio:el('dia').value+'T'+el('hora').value+':00-03:00',cupom:el('cupom').value.trim().toUpperCase(),status:'pendente',criado:serverTimestamp()};await setDoc(doc(db,'pedidos',id),p);el('resultado').textContent='Solicitação recebida. Protocolo: '+id+'\nEstimativa: '+fmt(calc())+'\nAguarde aprovação. Consulte neste mesmo navegador.';el('consulta-id').value=id;el('protocolo-anexo').value=id;guardar(id,calc());for(let i=0;i<imgs.length;i++){try{await enviar(id,'foto'+i,imgs[i]);}catch(err){el('resultado').textContent+='\nFoto '+(i+1)+' não enviada. Reenvie na seção de anexos.';}}}catch(e){el('resultado').textContent='Não foi possível enviar: '+e.message}finally{b.disabled=false}};
el('consulta-chave').required=false;el('consulta-chave').closest('input').hidden=true;
function renderPedido(p){
 const out=el('consulta-resultado');out.replaceChildren();
 const add=(parent,tag,txt,cls)=>{const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;parent.append(n);return n};
 const card=add(out,'div','','pedido-card');const labels={pendente:'Aguardando aprovação',aprovado:'Orçamento aprovado',confirmado:'Entrada confirmada',concluido:'Carreto concluído',cancelado:'Cancelado'};
 add(card,'h3',labels[p.status]||'Status indisponível');
 if(p.inicio)add(card,'p','Horário: '+new Date(p.inicio).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}));
 if(p.status!=='cancelado'){
 const level={pendente:0,aprovado:1,confirmado:2,concluido:4}[p.status]??-1;
 ['Solicitação recebida','Orçamento aprovado','Entrada confirmada','Realização do carreto','Carreto concluído'].forEach((t,i)=>add(card,'div',t,'pedido-etapa'+(i<=level?' feita':'')));
 }
 if(p.total!=null){const total=Math.round(Number(p.total)*100),rec=Number(p.recebidoCentavos||0);const v=add(card,'div','','pedido-valores');for(const [k,n] of [['Total aprovado',total],['Entrada de 50%',Math.ceil(total/2)],['Recebido',rec],['Saldo',Math.max(0,total-rec)]]){const r=add(v,'div','');add(r,'span',k);add(r,'strong',fmt(n/100));}}
 else add(card,'p','Orçamento em análise');
 if(p.status==='cancelado')add(card,'div','Motivo: '+(p.motivoCancelamento||'Não informado')+'. Valores recebidos sujeitos a acerto manual.','pedido-aviso');
}
let tipoConsulta='comprovante';
el('consulta-pedido').onsubmit=async e=>{e.preventDefault();el('consulta-acoes').hidden=true;el('consulta-resultado').textContent='Consultando…';try{await user();const id=el('consulta-id').value.trim(),s=await getDocFromServer(doc(db,'pedidos',id));if(!s.exists())throw Error('Pedido não encontrado');const p=s.data();if(p.owner!==auth.currentUser?.uid)throw Error('Acesso não autorizado');guardar(id);renderPedido(p);const ativo=['aprovado','confirmado'].includes(p.status)&&p.total!=null;el('consulta-acoes').hidden=!ativo;el('consulta-anexar').hidden=!ativo;el('consulta-zap').hidden=!ativo;tipoConsulta=p.status==='confirmado'?'saldo':'comprovante';const valor=tipoConsulta==='saldo'?Math.max(0,Math.round(p.total*100)-(p.recebidoCentavos||0))/100:Math.ceil(Math.round(p.total*100)/2)/100;el('consulta-zap').href='https://wa.me/5531985039115?text='+encodeURIComponent('Olá! Solicito Pix '+(tipoConsulta==='saldo'?'do saldo':'da entrada')+' de '+fmt(valor)+' do pedido '+id);el('protocolo-anexo').value=id}catch(e){el('consulta-acoes').hidden=true;el('consulta-resultado').textContent='Não foi possível consultar. Use o navegador original e confira o protocolo.'}};


const dia=el('dia'),hora=el('hora'),veiculo=el('v'),msg=el('agenda-status');
const dateBR=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
dia.min=dateBR.format(new Date());dia.max=dateBR.format(new Date(Date.now()+90*86400000));let seq=0;
async function agenda(){const n=++seq;hora.replaceChildren(new Option('Escolha um horário',''));hora.disabled=true;if(!dia.value)return;msg.textContent='Consultando agenda…';try{const day=dia.value,v=veiculo.value;const s=await getDocFromServer(doc(db,'agenda',day+'_'+v));const busy=s.data()?.slots||{};if(n!==seq)return;for(let h=7;h<=20;h++){const t=String(h).padStart(2,'0')+':00';if(!busy[h]&&!busy[h+1]&&new Date(day+'T'+t+':00-03:00')>new Date())hora.add(new Option(t,t));}hora.disabled=hora.options.length===1;msg.textContent=hora.disabled?'Nenhum horário disponível.':'Horários livres para solicitação; sujeitos à confirmação.';}catch(e){if(n===seq)msg.textContent='Não foi possível consultar a agenda.';}}
dia.addEventListener('change',agenda);veiculo.addEventListener('change',agenda);el('form').addEventListener('submit',e=>{if(hora.disabled||!hora.value){e.preventDefault();e.stopImmediatePropagation();msg.textContent='Escolha um horário disponível.';}},true);agenda();

el('consulta-anexar').onclick=()=>{el('tipo-anexo').value=tipoConsulta;ajustarTipo();el('form-anexo').scrollIntoView({behavior:'smooth'});};
el('form-anexo').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await user();const id=el('protocolo-anexo').value.trim(),tipo=el('tipo-anexo').value,n=Number(el('slot-anexo').value);if(!Number.isInteger(n)||n<0||n>4)throw Error('Posição inválida');const slot=tipo==='produto'?'foto'+n:tipo==='comprovante'?'entrada':'saldo';await enviar(id,slot,await compactar(el('arquivo-anexo').files[0]));el('status-anexo').textContent='Imagem enviada para análise. Pagamento não confirmado.';}catch(err){el('status-anexo').textContent=err.code==='permission-denied'?'Envio não permitido nesta etapa ou neste navegador. Confira a situação do pedido.':'Não foi possível enviar a imagem. Confira o arquivo e tente novamente.';}finally{b.disabled=false;}};

// Apenas protocolos e estimativas locais; autorização continua no Firebase.
const chaveLocal='marcao-pedidos-v1';
function recentes(){try{return JSON.parse(localStorage.getItem(chaveLocal)||'[]').filter(x=>typeof x.id==='string')}catch{return []}}
function mostrarRecentes(){const s=el('pedidos-salvos');s.replaceChildren(new Option('Escolha um pedido',''));for(const x of recentes())s.add(new Option(x.id,x.id));}
function guardar(id,estimativa){try{const xs=recentes(),old=xs.find(x=>x.id===id);localStorage.setItem(chaveLocal,JSON.stringify([{id,estimativa:estimativa??old?.estimativa},...xs.filter(x=>x.id!==id)].slice(0,30)));mostrarRecentes();el('pedidos-salvos').value=id}catch{}}
el('pedidos-salvos').onchange=()=>{el('consulta-id').value=el('pedidos-salvos').value;if(el('consulta-id').value)el('consulta-pedido').requestSubmit()};
mostrarRecentes();if(recentes().length){el('consulta-id').value=recentes()[0].id;el('pedidos-salvos').value=recentes()[0].id;el('consulta-pedido').requestSubmit();}

function ajustarTipo(){el('posicao-foto').hidden=el('tipo-anexo').value!=='produto';}el('tipo-anexo').addEventListener('change',ajustarTipo);ajustarTipo();
