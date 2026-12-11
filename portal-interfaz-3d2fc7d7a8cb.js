
window.PORTAL_DOMINIO=window.PORTAL_PAGES_CONFIG?.dominio||{"selecciones":["Ajedrez Mixto","Atletismo Hombres","Atletismo Mujeres","Balonmano Hombres","Balonmano Mujeres","Básquetbol Hombres","Básquetbol Mujeres","Escalada Deportiva Hombres","Escalada Deportiva Mujeres","Fútbol Hombres","Fútbol Mujeres","Futsal Hombres","Judo Hombres","Judo Mujeres","Karate Hombres","Karate Mujeres","Levantamiento de Pesas Hombres","Levantamiento de Pesas Mujeres","Natación Hombres","Natación Mujeres","Tenis Hombres","Tenis Mujeres","Tenis de Mesa Hombres","Tenis de Mesa Mujeres","Voleibol Hombres","Voleibol Mujeres"],"periodos":["2026-2","2027-1","2027-2","2028-1","2028-2","2029-1","2029-2","2030-1","2030-2","2031-1","2031-2","2032-1","2032-2","2033-1","2033-2","2034-1","2034-2","2035-1","2035-2"]};
(()=>{'use strict';
const names=window.PORTAL_DOMINIO.selecciones;
const menu=[['inicio','Inicio','home'],['nominas','Nóminas y selecciones','users'],['servicios','Servicios y enlaces','link'],['capitanes','Capitanes','crown'],['notificaciones','Actividad','mail'],['configuracion','Configuración','gear']];


const state={captainSync:null,captainSyncDetail:null,captainSyncBusy:false,mailProposals:[],mailLoaded:false,mailLoading:false,mailBusy:false,mailReview:null,actividadSection:'actividad',actividadLoading:false,actividadError:'',actividadItems:[],actividadStarted:false,actividadDeletingId:'',view:'inicio',services:[],servicesLoading:true,servicesBusy:false,servicesError:'',meetings:[],meetingLoading:true,meetingBusy:false,meetingError:'',meetingEdit:null,meetingLoadStarted:false,historyPeriod:'vigente',historyPeriods:[],historyActual:'',historyLoading:false,historyLoaded:false,historyError:'',admins:[],adminCurrentEmail:'',adminLoading:true,adminBusy:false,adminError:'',roster:{url:'',period:'2026-2',preview:null,loading:false,activating:false,error:'',activation:null,activeStatus:null,statusLoading:true,statusError:''},meetingSection:'programar',openMeeting:'',meetingSemestre:'',adminStarted:false};
let timer=null;
let rosterUrlTouched=false;
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(i)=>`<svg class="ico" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${i}"></use></svg>`;
const button=(label,act,sty='alt',extra='')=>`<button type="button" class="btn ${sty}" data-action="${act}" ${extra}>${label}</button>`;
const pill=(t,k='grey')=>`<span class="status-pill ${k}">${esc(t)}</span>`;
const field=(label,id,control,help='')=>`<div class="field"><label class="field-label" for="${id}">${label}</label>${control}${help?`<div class="help">${help}</div>`:''}</div>`;
const inp=(id,name,placeholder='',value='',type='text',req='')=>`<input class="input" type="${type}" id="${id}" name="${name}" placeholder="${esc(placeholder)}" value="${esc(value)}" ${req}>`;
const options=(arr,selected)=>arr.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}"${v===selected?' selected':''}>${esc(l)}</option>`}).join('');
const sel=(id,name,arr,selected)=>`<select class="input" name="${name}" id="${id}">${options(arr,selected)}</select>`;
const area=(id,name,placeholder='',value='')=>`<textarea class="input" id="${id}" name="${name}" rows="3" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`;
const section=(title,info='',right='')=>`<div class="section-title"><div><h2>${title}</h2>${info?`<small>${info}</small>`:''}</div>${right}</div>`;
const header=(_eyebrow,title,sub,right='')=>`<div class="page-lead"><div><h1>${esc(title)}</h1>${sub?`<p>${esc(sub)}</p>`:''}</div>${right}</div>`;
const mailFields={reunion:{titulo:'mTitle',fecha:'mDate',hora:'mTime',lugar:'mPlace',plazoRespuesta:'mDeadline',mensaje:'mAgenda'}};
const mailFormIds={reunion:'meetingForm'};
function mailReason(code){return ({hora_ausente_o_ambigua:'Completar o corregir la hora.',fecha_ausente_o_ambigua:'Completar o corregir la fecha.',lugar_ausente:'Completar el lugar o enlace.',periodo_programacion_por_completar:'Indicar el período de programación.',correccion_manual_por_validar:'Corrección guardada; requiere validación antes de una futura aprobación.',audiencia_parcial:'Los destinatarios no representan una audiencia completa del portal.',multiples_tipos_posibles:'El tipo de contenido requiere revisión.'})[code]||String(code).replace(/_/g,' ');}
function mailRequestId(){return window.crypto?.randomUUID?window.crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.floor(Math.random()*16);return(c==='x'?r:(r&3)|8).toString(16)});}
function mailBlock(type){
  const items=state.mailProposals.filter(p=>['pendiente','aprobado'].includes(p.estado)&&p.tipo===type);
  if(!items.length)return '';
  return `<div class="card" style="margin-bottom:18px"><div class="card-head"><h2>Convocatorias detectadas</h2>${pill(items.length+' pendientes','grey')}</div><div class="list">${items.map(p=>`<div class="listitem"><span class="itemicon">${icon('mail')}</span><div class="ltext"><strong>${esc(p.campos.titulo||'Correo sin asunto')}</strong><p>${esc(p.origen.cuenta)} · ${p.simulacion?'Datos ficticios':'Origen Gmail'}${p.motivosRevision.length?' · Campos por revisar':''}</p>${p.solicitudPendiente?'<p>Solicitud enviada; pendiente de sincronización.</p>':''}<div class="actions">${button('Revisar','mailReview:'+p.key,'ghost sm',(state.mailBusy||p.solicitudPendiente)?'disabled':'')}${p.aprobada?'':button('Descartar','mailDiscard:'+p.key,'danger sm',(state.mailBusy||p.solicitudPendiente)?'disabled':'')}</div></div></div>`).join('')}</div></div>`;
}
function mailLoad(){
  if(state.mailLoading||!window.google||!google.script||!google.script.run)return;
  state.mailLoading=true;
  google.script.run.withSuccessHandler(items=>{state.mailLoading=false;state.mailLoaded=true;state.mailProposals=Array.isArray(items)?items:[];if(state.view==='capitanes')render();})
    .withFailureHandler(()=>{state.mailLoading=false;state.mailLoaded=true;toast('No se pudieron consultar los correos detectados.');}).listarCorreosDetectadosFuncionario();
}
function mailCapture(){
  const review=state.mailReview;if(!review)return;
  const form=document.getElementById(mailFormIds[review.item.tipo]);
  if(!form||form.dataset.mailReviewKey!==review.item.key)return;
  Object.entries(mailFields[review.item.tipo]).forEach(([key,id])=>{const el=form.querySelector('#'+id);if(el)review.draft[key]=el.value;});
}
function mailClose(){if(!state.mailReview)return;state.meetingEdit=null;state.mailReview=null;}
function mailOpen(key){const item=state.mailProposals.find(x=>x.key===key&&x.tipo==='reunion'&&['pendiente','aprobado'].includes(x.estado));if(!item||item.solicitudPendiente||state.mailBusy)return;mailClose();setView('capitanes');state.meetingSection='programar';state.meetingEdit=null;state.mailReview={item:structuredMailCopy(item),draft:structuredMailCopy(item.campos),requestId:mailRequestId()};render();}
function structuredMailCopy(value){return JSON.parse(JSON.stringify(value));}
function mailDecorate(){const r=state.mailReview;if(!r)return;const form=document.getElementById('meetingForm');if(!form)return;form.dataset.mailReviewKey=r.item.key;form.noValidate=true;Object.entries(mailFields.reunion).forEach(([key,id])=>{const el=form.querySelector('#'+id);if(el)el.value=r.draft[key]||'';});form.insertAdjacentHTML('afterbegin',`<div class="callout orange" role="status"><strong>Convocatoria detectada desde Gmail</strong><p>${esc(r.item.origen.cuenta)} · ${esc(r.item.origen.gmailMessageId)} · versión ${r.item.version}</p><p>Revisa los datos. La creación necesita aprobación y confirmación; no enviará otra convocatoria de Chat. Los recordatorios válidos podrán enviarse cuando estén autorizados.</p><p>Destinatarios conservados: ${esc((r.item.audiencia.correos||[]).join(', '))}.</p>${r.item.motivosRevision.length?'<p>'+r.item.motivosRevision.map(c=>esc(mailReason(c))).join(' ')+'</p>':''}</div>`);form.querySelectorAll('button[type="button"]').forEach(el=>el.dataset.action='mailClose');if(r.item.aprobada)form.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=true);const submit=form.querySelector('button[type="submit"]');if(submit){submit.textContent=state.mailBusy?'Procesando…':r.item.aprobada?'Crear reunión':'Guardar corrección';submit.disabled=state.mailBusy||r.item.aprobada&&!r.item.creacionDefinitivaHabilitada;}if(!r.item.aprobada)form.insertAdjacentHTML('beforeend',button('Aprobar propuesta','mailApprove','primary sm',state.mailBusy?'disabled':''));form.insertAdjacentHTML('beforeend',button('Cerrar revisión','mailClose','ghost sm',state.mailBusy?'disabled':''));}
function mailSend(item,action,patch,requestId){
  if(state.mailBusy||!window.google||!google.script||!google.script.run)return;
  state.mailBusy=true;mailCapture();render();
  google.script.run.withSuccessHandler(result=>{
    state.mailBusy=false;
    const current=state.mailProposals.find(p=>p.key===item.key);
    if(current&&result.simulacion){current.version=result.version;current.estado=result.estado;if(action==='correct'){Object.assign(current.campos,patch.campos||{});current.motivosRevision=Array.from(new Set(current.motivosRevision.concat(['correccion_manual_por_validar'])));}}
    else if(current)current.solicitudPendiente=true;
    mailClose();render();toast(result.simulacion?(action==='discard'?'Correo descartado en la demostración.':'Corrección guardada en la demostración.'):'Solicitud enviada al conector; pendiente de sincronización.');
  }).withFailureHandler(err=>{state.mailBusy=false;render();toast(err?.message==='CD_VERSION_DESACTUALIZADA'?'La propuesta cambió. Cierra la revisión y vuelve a cargarla.':'No se pudo confirmar la solicitud. Puedes reintentar sin crear duplicados.');})
    .solicitarRevisionCorreoDetectadoFuncionario({key:item.key,version:item.version,action,patch,requestId});
}
function mailSave(form){
  const r=state.mailReview;
  if(!r||form.dataset.mailReviewKey!==r.item.key)return;
  if(r.item.aprobada){mailFinalize(false);return;}
  mailCapture();
  const campos={};Object.keys(mailFields[r.item.tipo]).forEach(key=>{campos[key]=String(r.draft[key]||'');});
  mailSend(r.item,'correct',{campos},r.requestId);
}
function mailFinalize(approve){
  const r=state.mailReview;if(!r||state.mailBusy||!window.google?.script?.run)return;
  mailCapture();const campos={};Object.keys(mailFields[r.item.tipo]).forEach(k=>campos[k]=String(r.draft[k]||''));
  if(!approve&&!window.confirm('¿Crear este contenido en el portal, sin enviar notificaciones?'))return;
  state.mailBusy=true;render();
  const runner=google.script.run.withSuccessHandler(result=>{
    state.mailBusy=false;mailClose();
    if(result.estado==='creado'){state.mailProposals=state.mailProposals.filter(p=>p.key!==r.item.key);render();toast(result.simulacion?'Creación simulada: no se guardaron registros reales.':'Contenido creado sin notificaciones.');}
    else{render();mailLoad();toast(result.simulacion?'Propuesta aprobada en la demostración.':'Aprobación enviada; espera la sincronización del conector.');}
  }).withFailureHandler(err=>{state.mailBusy=false;render();toast('No se pudo completar: '+String(err?.message||'revisa los datos y reintenta.'));});
  if(approve)runner.aprobarCorreoDetectadoFuncionario({key:r.item.key,version:r.item.version,patch:{campos},requestId:r.requestId});
  else runner.crearContenidoCorreoDetectadoFuncionario({key:r.item.key,version:r.item.version});
}
function mailAction(act){
  if(act==='mailApprove'){mailFinalize(true);return true;}
  if(act==='mailClose'){if(!state.mailBusy){mailClose();render();}return true;}
  if(act.startsWith('mailReview:')){mailOpen(act.slice(11));return true;}
  if(act.startsWith('mailDiscard:')){
    const item=state.mailProposals.find(p=>p.key===act.slice(12));
    if(item&&!item.solicitudPendiente){item.discardRequestId=item.discardRequestId||mailRequestId();mailSend(item,'discard',{},item.discardRequestId);}return true;
  }
  return false;
}

function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(timer);timer=setTimeout(()=>e.hidden=true,4200)}


function isMeetingsView(){return state.view==='capitanes';}

function loadActiveMeetings(){
  if(!isMeetingsView())return;
  if(!state.meetingLoadStarted&&!state.meetingBusy)loadMeetingsAdmin();
  if((state.meetingSection==='estadisticas'||state.meetingSection==='existentes'&&state.meetingShowStats)&&!state.historyLoaded&&!state.historyLoading)loadHistoricalStats();
}
function setView(v){mailClose();if(v==='reuniones')v='capitanes';if(!menu.some(x=>x[0]===v))v='inicio';closeMobileMenu(false);state.view=v;render();if(v==='inicio')cargarResumenInicio();if(v==='configuracion'&&!state.adminStarted)recargarAdministradores();if(v==='servicios'&&!servicesLoadStarted)loadAdminServices();loadActiveMeetings();if(v==='notificaciones')loadActividadAdmin();if(v==='capitanes'&&!state.mailLoaded)mailLoad();window.scrollTo({top:0,behavior:'instant'});}
function renderNav(){
  const nh=menu.map(([id,title,ic])=>`<button type="button" class="${state.view===id?'active':''}" data-view="${id}" aria-current="${state.view===id?'page':'false'}">${icon(ic)}<span>${title}</span></button>`).join('');
  $('#desktopNav').innerHTML=nh;
  const primary=[menu[0],menu[2],menu[3]];
  const primaryActive=id=>id==='reuniones'?isMeetingsView():id===state.view;
  const other=!primary.some(([id])=>primaryActive(id));
  $('#mobileNav').innerHTML=primary.map(([id,t,ic])=>`<button type="button" data-view="${id}" class="${primaryActive(id)?'active':''}" aria-current="${primaryActive(id)?'page':'false'}">${icon(ic)}<span>${t}</span></button>`).join('')+
    `<button type="button" data-mobile-menu class="${other||$('#staffApp').classList.contains('mobile-menu-open')?'active':''}" aria-label="Mostrar todas las secciones" aria-controls="staffSidebar" aria-expanded="${$('#staffApp').classList.contains('mobile-menu-open')}">${icon('menu')}<span>Más</span></button>`;
}

// Menú móvil: las opciones son las mismas de la barra de PC.
let mobileMenuReturnFocus=null;
function closeMobileMenu(restoreFocus=true){
  const app=$('#staffApp'), sidebar=$('#staffSidebar');
  const wasOpen=app.classList.contains('mobile-menu-open');
  app.classList.remove('mobile-menu-open');
  document.body.classList.remove('staff-menu-lock');
  $('#mobileMenuToggle').setAttribute('aria-expanded','false');
  $('#mobileMenuToggle').setAttribute('aria-label','Abrir todas las secciones');
  const bottom=$('#mobileNav [data-mobile-menu]');if(bottom)bottom.setAttribute('aria-expanded','false');
  if(window.matchMedia('(max-width:840px)').matches){sidebar.inert=true;sidebar.setAttribute('aria-hidden','true');}
  else{sidebar.inert=false;sidebar.removeAttribute('aria-hidden');}
  if(wasOpen&&restoreFocus&&mobileMenuReturnFocus&&mobileMenuReturnFocus.isConnected)mobileMenuReturnFocus.focus();
}
function openMobileMenu(){
  if(!window.matchMedia('(max-width:840px)').matches)return;
  const app=$('#staffApp'), sidebar=$('#staffSidebar');
  if(app.classList.contains('mobile-menu-open')){closeMobileMenu();return;}
  mobileMenuReturnFocus=document.activeElement;
  sidebar.inert=false;sidebar.removeAttribute('aria-hidden');
  app.classList.add('mobile-menu-open');
  document.body.classList.add('staff-menu-lock');
  $('#mobileMenuToggle').setAttribute('aria-expanded','true');
  $('#mobileMenuToggle').setAttribute('aria-label','Cerrar menú de secciones');
  const bottom=$('#mobileNav [data-mobile-menu]');if(bottom)bottom.setAttribute('aria-expanded','true');
  $('#mobileMenuClose').focus();
}
function syncMobileMenu(){if(!window.matchMedia('(max-width:840px)').matches)closeMobileMenu(false);else if(!$('#staffApp').classList.contains('mobile-menu-open')){const side=$('#staffSidebar');side.inert=true;side.setAttribute('aria-hidden','true');}}
window.addEventListener('resize',syncMobileMenu);
document.addEventListener('keydown',function(e){
  if(!$('#staffApp').classList.contains('mobile-menu-open'))return;
  if(e.key==='Escape'){e.preventDefault();closeMobileMenu();return;}
  if(e.key!=='Tab')return;
  const items=Array.from($('#staffSidebar').querySelectorAll('button:not([disabled])'));
  if(!items.length)return;
  const first=items[0],last=items[items.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
});

function render(){PortalUI.capture();mailCapture();renderNav();const f={inicio:home,nominas:roster,servicios:services,capitanes:captains,notificaciones:notifications,configuracion:settings};$('#screen').innerHTML=`${f[state.view]()}<div class="footer">Departamento de Deportes · Universidad de Santiago de Chile</div>`;mailDecorate();
  document.querySelectorAll('form[data-service-form]').forEach(form=>{const item=state.services.find(x=>x.id===form.dataset.serviceForm);if(item)form.dataset.recordVersion=item.version||'';});
  const meeting=state.meetings.find(x=>x.id===(state.meetingEdit||state.openMeeting));['meetingForm','meetingAttendanceForm','meetingMinutesForm'].forEach(id=>{const form=document.getElementById(id);if(form&&meeting)form.dataset.recordVersion=meeting.version||'';});
  PortalUI.restore(state.view+'|'+(state.view==='capitanes'?(state.meetingEdit||state.openMeeting||'nuevo'):''));
  if(state.servicesBusy&&state.view==='servicios'||state.meetingBusy&&state.view==='capitanes')document.querySelectorAll('#screen form input,#screen form select,#screen form textarea,#screen form button').forEach(el=>el.disabled=true);
}
function hoyChileInicio(){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
function statusResumenInicio(cargando,error,valor){return error?'—':cargando?'…':String(valor)}
function estadoConexionInicio(cargando,error,ok){return cargando?pill('Consultando','grey'):error?pill('Error','bad'):ok?pill('Disponible','ok'):pill('Sin datos','grey')}
function reunionesProximasInicio(){
  const hoy=hoyChileInicio();
  return (state.meetings||[]).filter(m=>m.status!=='Cancelada'&&String(m.date||'')>=hoy)
    .slice().sort((a,b)=>(String(a.date||'')+'T'+String(a.time||'')).localeCompare(String(b.date||'')+'T'+String(b.time||''))).slice(0,3);
}
function formatoFechaInicio(fecha,hora){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha||''));
  if(!m)return String(fecha||'');
  return m[3]+'/'+m[2]+'/'+m[1]+(hora?' · '+hora:'');
}
function contenidoActividadInicio(){
  if(state.actividadLoading||!state.actividadStarted)return '<div class="empty">Consultando actividad…</div>';
  if(state.actividadError)return '<div class="empty">No se pudo consultar la actividad.</div>';
  const datos=(state.actividadItems||[]).slice(0,3);
  return datos.length?datos.map(item=>`<div class="dashboard-entry"><span class="dashboard-entry-icon">${icon(item.categoria==='error'?'alert':item.categoria==='notificacion'?'mail':'clock')}</span><div><strong>${esc(item.accion||'Movimiento registrado')}</strong><small>${esc(item.modulo||'Sistema')} · ${esc(actividadFechaVisible(item.fecha))}</small></div></div>`).join(''):'<div class="empty">Todavía no hay movimientos registrados.</div>';
}
function home(){
  const proximas=reunionesProximasInicio();
  const nomin=state.roster.activeStatus;
  const errores=[state.servicesError,state.meetingError,state.roster.statusError].filter(Boolean);
  const lista=state.meetingLoading?'<div class="empty">Consultando reuniones…</div>':state.meetingError?'<div class="empty">No se pudieron consultar las reuniones.</div>':proximas.length?proximas.map(m=>{
    const inv=Array.isArray(m.invitados)?m.invitados:[];
    const cap=inv.filter(i=>i.capitan);
    const respondidos=cap.filter(i=>i.respuesta&&i.respuesta.kind).length;
    return `<div class="dashboard-entry"><span class="dashboard-entry-icon">${icon('calendar')}</span><div><strong>${esc(m.title||'Reunión')}</strong><small>${esc(formatoFechaInicio(m.date,m.time))} · ${esc(m.place||'Lugar por confirmar')}</small><small>${respondidos} de ${cap.length} confirmaciones recibidas</small></div></div>`;
  }).join(''):'<div class="empty">No hay próximas reuniones.</div>';
  return `${header('','Inicio','Resumen del portal y próximas reuniones.',button('Actualizar','refreshDashboard','ghost sm'))}
  <div class="grid cols2 dashboard-kpis">
    <div class="card stat"><div class="icobox">${icon('users')}</div><strong>${state.roster.statusError?'—':state.roster.statusLoading?'…':nomin&&nomin.activa?esc(nomin.semestre||'Activa'):'—'}</strong><small>Nómina activa</small></div>
    <div class="card stat"><div class="icobox orange">${icon('link')}</div><strong>${statusResumenInicio(state.servicesLoading,state.servicesError,state.services.filter(s=>s.active===true).length)}</strong><small>Servicios disponibles</small></div>
  </div>
  ${errores.length?`<div class="callout orange dashboard-warning" role="status">Hay información que no se pudo actualizar. ${button('Reintentar','refreshDashboard','ghost sm')}</div>`:''}
  <div class="dashboard-actions"><button type="button" class="btn alt" data-view="servicios">${icon('plus')} Nuevo servicio</button><button type="button" class="btn ghost" data-view="capitanes">${icon('crown')} Capitanes</button></div>
  <div class="grid cols2 dashboard-panels">
    <div class="card"><div class="card-head"><h2>Próximas reuniones</h2>${button('Ver todas','goMeetings','ghost sm')}</div><div class="dashboard-entry-list">${lista}</div></div>
    <div class="card"><div class="card-head"><h2>Actividad reciente</h2>${button('Ver actividad','historial','ghost sm')}</div><div class="dashboard-entry-list">${contenidoActividadInicio()}</div></div>
  </div>`;
}
function roster(){const x=state.roster,p=x.preview;const avisos=p&&p.avisos?p.avisos:[];const active=x.activeStatus&&x.activeStatus.activa;return `${header('Gestión semestral','Nóminas y selecciones','Consulta y administra la nómina vigente.')}
<div class="card full-width-card">
  <div class="card-head"><h2>Nómina oficial</h2>${pill(x.loading?'Consultando':p?'Consulta lista':active?'Activa':'Sin consultar',p||active?'ok':'wait')}</div>
  ${active?`<p class="small muted" style="margin:0 0 14px">Semestre activo: <strong>${esc(x.activeStatus.semestre)}</strong></p>`:''}
  <form class="forms" id="rosterForm">
    ${field('Semestre','rosterPeriod',sel('rosterPeriod','period',window.PORTAL_DOMINIO.periodos.map(p=>[p,p.slice(0,4)+' · '+(p.endsWith('-1')?'Primer':'Segundo')+' semestre']),x.period))}
    ${field('Enlace de Google Sheets','rosterUrl',inp('rosterUrl','url','https:' + '/' + '/docs.google.com/spreadsheets/d/...',x.url,'url'))}
    <div class="actions"><button type="submit" class="btn" ${x.loading?'disabled':''}>${icon(x.loading?'clock':'eye')} ${x.loading?'Consultando...':'Revisar nómina'}</button>${button('Limpiar resultados','resetRoster','ghost',x.loading?'disabled':'')}</div>
  </form>
  ${x.error?`<div class="callout orange" style="margin-top:15px"><strong>No se pudo consultar la nómina</strong><p>${esc(x.error)}</p></div>`:''}
</div>
${p?`
${section('Resumen')}
<div class="grid cols4"><div class="card stat"><div class="icobox">${icon('users')}</div><strong>${p.deportistasUnicos}</strong><small>Deportistas activos</small></div><div class="card stat"><div class="icobox orange">${icon('file')}</div><strong>${p.inscripcionesValidas}</strong><small>Inscripciones válidas</small></div><div class="card stat"><div class="icobox">${icon('check')}</div><strong>${p.seleccionesDetectadas}/26</strong><small>Selecciones</small></div><div class="card stat"><div class="icobox orange">${icon('alert')}</div><strong>${p.totalObservaciones}</strong><small>Observaciones</small></div></div>
<p class="muted small" style="margin:13px 2px 0">${p.deportistasEnVariasSelecciones} en varias selecciones · ${p.correosSinInformar} sin correo · ${p.correosNoInstitucionales} correos externos</p>
${section('Bajas')}
<div class="grid cols3"><div class="card stat"><div class="icobox">${icon('users')}</div><strong>${p.bajasRegistradas}</strong><small>Deportistas en bajas</small></div><div class="card stat"><div class="icobox orange">${icon('shield')}</div><strong>${p.deportistasEnBajasCoincidentes}</strong><small>Coinciden con ingresos</small></div><div class="card stat"><div class="icobox orange">${icon('shield')}</div><strong>${p.inscripcionesExcluidasPorBaja}</strong><small>Inscripciones excluidas</small></div></div>
${p.controlBajasConfiable?'':`<div class="callout orange" style="margin-top:14px"><strong>Revisar bajas</strong><p>Hay registros incompletos o duplicados.</p></div>`}
${avisos.length?`${section('Observaciones',String(Number(p.totalObservaciones))+' pendientes')}<div class="card"><div class="list">${avisos.map(a=>`<div class="notice">${icon('alert')}<div><strong>${a.pestana?esc(a.pestana)+' · ':''}Fila ${Number(a.fila)}</strong><small>${esc(a.mensaje)}</small></div></div>`).join('')}</div></div>`:''}
${section('Inscripciones por selección')}
<div class="card"><div class="scroll-table"><table class="table"><thead><tr><th>Selección</th><th>Inscripciones activas</th></tr></thead><tbody>${p.porSeleccion.map(a=>`<tr><td>${esc(a.seleccion)}</td><td>${Number(a.inscripciones)}</td></tr>`).join('')}</tbody></table></div></div>
<div class="callout ${p.puedeActivarse?'soft':'orange'}" style="margin-top:18px"><strong>${p.puedeActivarse?'Nómina lista para activar':'No se puede activar todavía'}</strong>${p.puedeActivarse?`<div class="actions" style="margin-top:12px"><button type="button" class="btn" data-action="activateRoster" ${x.activating?'disabled':''}>${icon(x.activating?'clock':'shield')} ${x.activating?'Activando...':'Activar nómina'}</button></div>`:`<p>${(p.requisitosActivacion||[]).map(esc).join(' ')}</p>`}${x.activation?`<p style="margin-top:10px">Activada: ${esc(x.activation.semestre)}.</p>`:''}</div>
`:''}`}












function services(){
  const cards=state.services.map(s=>`<div class="card"><div class="row between"><span class="itemicon ${s.icon==='file'?'orange':''}">${icon(s.icon||'link')}</span>${pill(s.active?'Visible en el portal':'Oculto en el portal',s.active?'ok':'grey')}</div><form class="forms" data-service-form="${esc(s.id)}" style="margin-top:14px">${field('Nombre del servicio','serviceName-'+esc(s.id),inp('serviceName-'+esc(s.id),'name','Nombre del servicio',s.name,'text','required'))}${field('Descripción, requisitos y contacto','serviceDescription-'+esc(s.id),area('serviceDescription-'+esc(s.id),'description','Información que verá el deportista',s.description||''))}${s.id==='cert_pertenencia'?'<div class="help">Descarga automática desde la nómina: no necesita enlace externo.</div>':field('Enlace del servicio (opcional)','serviceUrl-'+esc(s.id),inp('serviceUrl-'+esc(s.id),'url','https:' + '/' + '/...',s.url||'','url'))}<div class="checks"><label><input type="checkbox" name="active" ${s.active?'checked':''}> Mostrar en el portal del deportista</label></div><div class="actions"><button class="btn alt" type="submit" ${state.servicesBusy?'disabled':''}>Guardar cambios</button>${s.id==='cert_pertenencia'?'':button('Eliminar',`deleteService:${encodeURIComponent(s.id)}`,'danger sm',state.servicesBusy?'disabled':'')}</div></form></div>`).join('');
  const body=state.servicesLoading?'<div class="card" role="status" aria-live="polite"><p class="muted small">Cargando servicios…</p></div>':state.servicesError?`<div class="card"><p class="help" role="alert" style="margin:0 0 12px;white-space:pre-line">${esc(state.servicesError)}</p><button class="btn alt" type="button" data-action="reloadServices">Reintentar</button></div>`:cards?`<div class="grid cols2">${cards}</div>`:'<div class="card"><div class="empty">Todavía no hay servicios. Puedes agregar el primero a continuación.</div></div>';
  return `${header('Accesos del deportista','Servicios y enlaces','Administra los servicios que aparecen en el portal del deportista.')} ${body}${section('Nuevo servicio')}<div class="card"><form class="forms" id="addServiceForm"><div class="two">${field('Nombre','sName',inp('sName','name','Ej.: Implementación deportiva','','text','required'))}${field('Enlace (opcional)','sURL',inp('sURL','url','https:' + '/' + '/...','','url'))}</div>${field('Descripción, requisitos y contacto','sDescription',area('sDescription','description','Información que verá el deportista'))}<button type="submit" class="btn" ${state.servicesBusy||state.servicesLoading?'disabled':''}>${icon('plus')} Agregar servicio</button></form></div>`
}
// Acciones reales de capitanes; todas se validan de nuevo en el servidor.









function captainSyncStamp(value){const d=new Date(value);return isNaN(d.getTime())?'Sin fecha':new Intl.DateTimeFormat('es-CL',{timeZone:'America/Santiago',dateStyle:'short',timeStyle:'short'}).format(d);}
function captainSyncLabel(code){return ({desactivado:'Desactivada',observacion:'En observación',sincronizado:'Sincronizada',conflictos:'Conflictos pendientes',requiere_aprobacion:'Retiros por aprobar',captura_caducada:'Captura caducada',sin_captura:'Sin captura'})[code]||String(code||'Sin captura').replace(/_/g,' ');}
function captainSyncBlock(){
  const x=state.captainSync;if(!x)return '';
  const detail=state.captainSyncDetail;
  return `<div class="card" style="margin-bottom:18px"><div class="card-head"><h2>Sincronización de capitanes</h2>${pill(captainSyncLabel(x.estado),x.estado==='sincronizado'?'ok':'grey')}</div><p>${Number(x.identificados)||0} capitanes identificados · ${Number(x.conflictos)||0} conflictos pendientes</p><p class="muted">Última sincronización válida: ${esc(x.ultimaSincronizacion?captainSyncStamp(x.ultimaSincronizacion):'Sin aplicar')}${x.ultimaLectura?' · Última captura: '+esc(captainSyncStamp(x.ultimaLectura)):''}</p><div class="actions">${button(detail?'Cerrar detalles':'Consultar detalles',detail?'captainSyncClose':'captainSyncDetails','ghost sm',state.captainSyncBusy?'disabled':'')}</div>${detail?captainSyncDetails(detail):''}</div>`;
}
function captainSyncDetails(d){
  if(d.desactivado)return '<div class="muted-block">Sincronización desactivada. Las designaciones existentes se conservan. No se consultan Contactos desde este bloque.</div>';
  const rows=d.candidatos||[],busy=state.captainSyncBusy||d.aplicada;
  return `<div class="list">${rows.map((r,i)=>{const conflict=(d.conflictos||[]).find(c=>c.resource===r.resource),opts=(r.options||[]).flatMap(o=>o.selecciones.map(s=>({correo:o.correo,seleccion:s}))),decision=d.decisiones?.[r.resource];return `<div class="listitem"><div class="ltext"><strong>${esc(r.resource)}</strong><p>${esc(conflict?captainSyncLabel(conflict.motivo):decision?'Decisión registrada':'Coincidencia inequívoca')}</p><select class="input" id="captainSyncChoice${i}" ${busy?'disabled':''}><option value="">Sin decisión manual</option><option value="omitir" ${decision?.omitir?'selected':''}>Excluir de esta captura</option>${opts.map((o,j)=>`<option value="${j}" ${decision?.correo===o.correo&&decision?.seleccion===o.seleccion?'selected':''}>${esc(o.correo+' · '+o.seleccion)}</option>`).join('')}</select><div class="actions">${button('Guardar decisión','captainSyncResolve:'+i,'ghost sm',busy?'disabled':'')}</div></div></div>`;}).join('')||'<p class="muted">El grupo está vacío. No se aplicarán retiros sin aprobación explícita.</p>'}</div>${(d.cambios||[]).length?`<p>${d.cambios.map(c=>esc(c.seleccion+': '+c.tipo)).join(' · ')}</p>`:''}${d.requiereAprobacion?`<div class="callout orange">Grupo vacío o retiros masivos: se requiere aprobación explícita.${button('Aprobar retiros de esta captura','captainSyncRetire','danger sm',busy||d.conflictos?.length||!d.estado.gestionadas?.length?'disabled':'')}</div>`:''}<p class="help">Las decisiones se validan en el servidor y no conceden acceso fuera de la nómina. Mientras existan conflictos pendientes no se aplica la captura.</p>`;
}
function captainSyncCall(method,input){
  if(state.captainSyncBusy||!window.google?.script?.run)return;
  state.captainSyncBusy=true;render();
  const rpc=google.script.run.withSuccessHandler(result=>{state.captainSyncBusy=false;if(method==='obtenerDetalleSincronizacionCapitanesFuncionario'){state.captainSyncDetail=result;state.captainSync=result.estado;render();}else{state.captainSync=result;state.captainSyncDetail=null;render();loadMeetingsAdmin();toast('Decisión validada. No se enviaron notificaciones.');}}).withFailureHandler(err=>{state.captainSyncBusy=false;render();toast(String(err?.message||'No se pudo completar. Vuelve a consultar la captura.'));});
  if(method==='obtenerDetalleSincronizacionCapitanesFuncionario')rpc.obtenerDetalleSincronizacionCapitanesFuncionario();
  else if(method==='resolverConflictoCapitanesFuncionario')rpc.resolverConflictoCapitanesFuncionario(input);
  else rpc.aprobarRetirosCapitanesFuncionario(input);
}
function captainSyncAction(act){
  if(act==='captainSyncClose'){if(!state.captainSyncBusy){state.captainSyncDetail=null;render();}return true;}
  if(act==='captainSyncDetails'){captainSyncCall('obtenerDetalleSincronizacionCapitanesFuncionario');return true;}
  if(act.startsWith('captainSyncResolve:')){
    const d=state.captainSyncDetail,i=Number(act.split(':')[1]),row=d?.candidatos?.[i],el=document.getElementById('captainSyncChoice'+i);if(!row||!el)return true;
    const opts=(row.options||[]).flatMap(o=>o.selecciones.map(s=>({correo:o.correo,seleccion:s}))),decision=el.value==='omitir'?{omitir:true}:el.value===''?null:opts[Number(el.value)];
    if(decision===undefined)return true;
    captainSyncCall('resolverConflictoCapitanesFuncionario',{captureHash:d.estado.captureHash,version:d.estado.version,decisionVersion:d.estado.decisionVersion,resource:row.resource,decision});return true;
  }
  if(act==='captainSyncRetire'){
    const d=state.captainSyncDetail;if(d&&window.confirm('¿Aprobar los retiros indicados para esta captura? Se conservará el historial.'))captainSyncCall('aprobarRetirosCapitanesFuncionario',{captureHash:d.estado.captureHash,version:d.estado.version,decisionVersion:d.estado.decisionVersion,confirmar:true});return true;
  }
  return false;
}

function captains(){return header('','Capitanes de selección','Gestión de reuniones',button('Actualizar','reloadMeetings','ghost sm'))+captainSyncBlock()+mailBlock('reunion')+meetings();}
function meetingStamp(x){return String(x||'').replace('T',' ').slice(0,16);}
function meetingStatus(q){return pill(q.status,q.status==='Programada'?'ok':q.status==='Cancelada'?'bad':'grey');}
function meetingStats(m){const items=m.invitados||[],designados=items.filter(x=>!!x.capitan),count={si:0,no:0,rep:0,pend:0,sin:items.length-designados.length};designados.forEach(x=>{let k=x.respuesta&&x.respuesta.kind;if(k==='Asistiré')count.si++;else if(k==='No asistiré')count.no++;else if(k==='Reemplazante')count.rep++;else count.pend++;});return count;}
function meetingAttendanceStats(m){
 const lista=m?.invitados||[], registros=m?.asistencia||{};
 const total={pres:0,aus:0,just:0,pend:0};
 lista.forEach(x=>{const s=registros[x.seleccion]?.estado;
  if(s==='Presente')total.pres++;else if(s==='Ausente')total.aus++;
  else if(s==='Justificado')total.just++;else total.pend++;
 });
 return total;
}


// Indicadores de confirmación, no registro de asistencia. El servidor ya filtra
// las confirmaciones de capitanes no vigentes; sin designación se informa aparte.
function meetingPct(n,d){return d?Math.round(100*n/d):null;}
function meetingPctLabel(n,d){const p=meetingPct(n,d);return p===null?'—':p+'%';}
function meetingTodayChile(){
 const partes=new Intl.DateTimeFormat('en-US',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const obj={};partes.forEach(p=>obj[p.type]=p.value);
 return obj.year+'-'+obj.month+'-'+obj.day;
}
function meetingPeriodClosed(m,today){
 if(m.status==='Cancelada')return false;
 // No se penalizan respuestas pendientes cuando el plazo sigue abierto.
 return (m.deadline||m.date)<today || (m.status==='Finalizada' && !m.deadline);
}
function meetingBreakdown(invited){
 const result={si:0,no:0,rep:0,pend:0,sin:0,total:0};
 (invited||[]).forEach(item=>{
  if(!item.capitan){result.sin++;return;}
  result.total++;
  const r=item.respuesta?.kind;
  if(r==='Asistiré')result.si++;
  else if(r==='Reemplazante')result.rep++;
  else if(r==='No asistiré')result.no++;
  else result.pend++;
 });
 return result;
}
function meetingChartHtml(d){
 if(!d.total)return '<div class="meet-chart" aria-label="Sin capitanes designados"></div>';
 const valores=[['si','m-yes','Capitán'],['rep','m-rep','Reemplazante'],['no','m-no','No asistirá'],['pend','m-pending','Sin respuesta']];
 const etiqueta=valores.map(([k,,n])=>n+': '+d[k]).join(', ');
 return `<div class="meet-chart" role="img" aria-label="${esc(etiqueta)}">${valores.map(([k,cls])=>`<span class="${cls}" style="width:${100*d[k]/d.total}%"></span>`).join('')}</div>`;
}
function meetingAnalyticsData(lista,fecha){
 const validas=(lista||[]).filter(m=>m.status!=='Cancelada');
 const finalizadas=validas.filter(m=>meetingPeriodClosed(m,fecha));
 const totals={si:0,rep:0,no:0,pend:0,sin:0,total:0};
 const porSeleccion=Object.create(null);
 finalizadas.forEach(m=>{
  const b=meetingBreakdown(m.invitados);
  Object.keys(totals).forEach(k=>totals[k]+=b[k]);
  (m.invitados||[]).forEach(inv=>{
   const nombre=String(inv.seleccion||'').trim();
   if(!nombre)return;
   const r=porSeleccion[nombre]||(porSeleccion[nombre]={name:nombre,total:0,si:0,rep:0,no:0,pend:0,sin:0});
   if(!inv.capitan){r.sin++;return;}
   r.total++;
   const respuesta=inv.respuesta?.kind;
   if(respuesta==='Asistiré')r.si++;
   else if(respuesta==='Reemplazante')r.rep++;
   else if(respuesta==='No asistiré')r.no++;
   else r.pend++;
  });
 });
 const equipos=Object.values(porSeleccion).filter(x=>x.total>0).sort((a,b)=>{
  const pa=(a.pend+a.no)/a.total,pb=(b.pend+b.no)/b.total;
  return pb-pa||(b.pend+b.no)-(a.pend+a.no)||a.name.localeCompare(b.name,'es');
 });
 return {validas,finalizadas,totals,equipos};
}
function historyPeriodControl(){
 const active=state.historyActual||state.meetingSemestre||state.roster.activeStatus?.semestre||'vigente';
 const anteriores=(state.historyPeriods||[]).filter(p=>p.semestre!==active);
 const opciones=`<option value="vigente" ${state.historyPeriod==='vigente'?'selected':''}>Actual · ${esc(active)}</option>`+
   anteriores.map(p=>`<option value="${esc(p.semestre)}" ${p.semestre===state.historyPeriod?'selected':''}>${esc(p.semestre)}</option>`).join('');
 return `<div class="meet-hist-toolbar"><div class="meet-hist-control"><label for="historyPeriod">Semestre</label><select class="input" id="historyPeriod">${opciones}</select></div>${button('Actualizar','reloadHistoricalStats','ghost sm')}</div>`;
}
function historyPeriodView(){
 if(state.historyLoading)return '<div class="card"><div class="empty">Consultando historial…</div></div>';
 if(state.historyError)return `<div class="card"><div class="callout orange">${esc(state.historyError)}</div></div>`;
 const dato=(state.historyPeriods||[]).find(p=>p.semestre===state.historyPeriod);
 if(!dato)return '<div class="card"><div class="empty">No hay datos guardados para ese semestre.</div></div>';
 if(dato.error)return `<div class="card"><div class="callout orange">${esc(dato.error)}</div></div>`;
 const t=dato.totals||{total:0,si:0,rep:0,no:0,pend:0,sin:0};
 const tarjetas=`<div class="meet-metrics">
 <div class="meet-metric"><strong>${meetingPctLabel(t.si+t.rep,t.total)}</strong><span>Cobertura comprometida</span><small>${t.si+t.rep} de ${t.total}</small></div>
 <div class="meet-metric"><strong>${meetingPctLabel(t.si+t.rep+t.no,t.total)}</strong><span>Respuestas recibidas</span><small>${t.si+t.rep+t.no} de ${t.total}</small></div>
 <div class="meet-metric"><strong>${t.pend}</strong><span>Sin respuesta</span><small>Plazos cerrados</small></div>
 <div class="meet-metric"><strong>${t.rep}</strong><span>Reemplazos</span><small>${dato.reunionesEvaluadas||0} reuniones evaluadas</small></div></div>`;
 const reuniones=`<div class="card meet-table-card"><h2>Por reunión</h2><div class="meet-period-list">${(dato.reuniones||[]).length?(dato.reuniones||[]).map(m=>{
 const d={si:m.si||0,rep:m.rep||0,no:m.no||0,pend:m.pend||0,total:m.total||0,sin:m.sin||0};
 return `<div class="meet-period-row"><div class="meet-period-row__head"><div><strong>${esc(m.title)}</strong><small>${esc(m.date)}</small></div><span class="meet-period-row__value">${meetingPctLabel(d.si+d.rep,d.total)}</span></div>${meetingChartHtml(d)}<div class="meet-period-row__foot"><span>${d.si} capitán</span><span>${d.rep} reemplazos</span><span>${d.no} no asistirán</span><span>${d.pend} sin respuesta</span></div></div>`;
 }).join(''):'<div class="empty">No hay reuniones con plazo cerrado.</div>'}</div></div>`;
 const equipos=`<div class="card meet-table-card"><h2>Por selección</h2><div class="scroll-table"><table class="meet-selection-table"><thead><tr><th>Selección</th><th class="num">Cobertura</th><th class="num">Sin respuesta</th><th class="num">No asistirá</th><th class="num">Reemplazos</th><th class="num">Reuniones</th></tr></thead><tbody>${(dato.equipos||[]).length?(dato.equipos||[]).map(x=>{
 const inc=(x.pend||0)+(x.no||0);return `<tr><td><strong>${esc(x.name)}</strong>${inc>=2?`<div class="meet-repeated">${inc} reuniones sin cobertura</div>`:''}</td><td class="num">${meetingPctLabel((x.si||0)+(x.rep||0),x.total||0)}</td><td class="num">${x.pend||0}</td><td class="num">${x.no||0}</td><td class="num">${x.rep||0}</td><td class="num">${x.total||0}</td></tr>`;
 }).join(''):'<tr><td colspan="6">Sin confirmaciones registradas.</td></tr>'}</tbody></table></div></div>`;
 const nota=(dato.reconstruidas||0)>0?`<p class="meet-hist-explain">${dato.reconstruidas} reuniones anteriores a esta mejora se reconstruyeron desde las designaciones y respuestas guardadas. Si hubo cambios de capitán, el total de convocados puede ser aproximado.</p>`:'';
 return `${tarjetas}${nota}${reuniones}${equipos}<p class="meet-note">Histórico de confirmaciones. No acredita asistencia presencial.</p>`;
}
function loadHistoricalStats(){
 if(state.historyLoading)return;
 state.historyLoading=true;state.historyError='';if(isMeetingsView()&&state.meetingSection==='estadisticas')render();
 if(!window.google||!google.script||!google.script.run){state.historyLoading=false;state.historyError='Esta consulta necesita Google Apps Script.';if(isMeetingsView())render();return;}
 google.script.run.withSuccessHandler(function(res){state.historyLoading=false;state.historyLoaded=true;state.historyError='';state.historyPeriods=Array.isArray(res&&res.periodos)?res.periodos:[];state.historyActual=String(res&&res.actual||'');
 if(state.historyPeriod!=='vigente'&&!state.historyPeriods.some(x=>x.semestre===state.historyPeriod))state.historyPeriod='vigente';
 if(isMeetingsView()&&state.meetingSection==='estadisticas')render();
 }).withFailureHandler(function(err){state.historyLoading=false;state.historyLoaded=true;state.historyError=String(err&&err.message||'No se pudo consultar el historial.');if(isMeetingsView()&&state.meetingSection==='estadisticas')render();}).obtenerHistorialSemestralFuncionario();
}
function meetingAnalytics(){
 const periodBar=historyPeriodControl();
 if(state.historyPeriod!=='vigente')return periodBar+historyPeriodView();
 const datos=meetingAnalyticsData(state.meetings,meetingTodayChile());
 const tot=datos.totals;
 const empty='<div class="card"><div class="empty">Aún no hay reuniones con el plazo de confirmación cerrado.</div></div>';
 const leyenda=`<div class="meet-legend"><span><b style="background:#008f88"></b>Capitán</span><span><b style="background:#3c90bb"></b>Reemplazante</span><span><b style="background:#d99834"></b>No asistirá</span><span><b style="background:#b1c3c6"></b>Sin respuesta</span></div>`;
 const resumen=datos.finalizadas.length?`<div class="meet-metrics">
   <div class="meet-metric"><strong>${meetingPctLabel(tot.si+tot.rep,tot.total)}</strong><span>Cobertura comprometida</span><small>${tot.si+tot.rep} de ${tot.total}</small></div>
   <div class="meet-metric"><strong>${meetingPctLabel(tot.si+tot.rep+tot.no,tot.total)}</strong><span>Respuestas recibidas</span><small>${tot.si+tot.rep+tot.no} de ${tot.total}</small></div>
   <div class="meet-metric"><strong>${tot.pend}</strong><span>Sin respuesta</span><small>Plazos cerrados</small></div>
   <div class="meet-metric"><strong>${tot.rep}</strong><span>Reemplazos confirmados</span><small>${datos.finalizadas.length} reunión(es) evaluadas</small></div>
 </div><div class="card meet-overview"><h2>Balance general</h2>${meetingChartHtml(tot)}${leyenda}${tot.sin?`<p class="meet-note">${tot.sin} convocatorias sin capitán designado, informadas por separado.</p>`:''}</div>`:empty;
 const porReunion=`<div class="card meet-table-card"><div class="card-head"><h2>Por reunión</h2>${button('Actualizar','reloadMeetings','ghost sm')}</div><div class="meet-period-list">${state.meetings.length?state.meetings.map(m=>{
  const closed=meetingPeriodClosed(m,meetingTodayChile());const cancel=m.status==='Cancelada';const d=meetingBreakdown(m.invitados);
  const value=cancel?'—':meetingPctLabel(d.si+d.rep,d.total);
  return `<div class="meet-period-row"><div class="meet-period-row__head"><div><strong>${esc(m.title)}</strong><small>${esc(m.date)} · ${cancel?'Cancelada':closed?'Plazo cerrado':'Confirmaciones abiertas'}</small></div><span class="meet-period-row__value">${value}</span></div>
  ${cancel?'':`${meetingChartHtml(d)}<div class="meet-period-row__foot"><span>${d.si} capitán</span><span>${d.rep} reemplazos</span><span>${d.no} no asistirán</span><span>${d.pend} sin respuesta</span>${d.sin?`<span>${d.sin} sin capitán</span>`:''}</div>`}</div>`;
 }).join(''):'<div class="empty">Todavía no hay reuniones.</div>'}</div></div>`;
 const porEquipo=datos.finalizadas.length?`<div class="card meet-table-card"><h2>Por selección</h2><div class="scroll-table"><table class="meet-selection-table"><thead><tr><th>Selección</th><th class="num">Cobertura</th><th class="num">Sin respuesta</th><th class="num">No asistirá</th><th class="num">Reemplazos</th><th class="num">Reuniones</th></tr></thead><tbody>${datos.equipos.length?datos.equipos.map(t=>{
  const incumplimientos=t.pend+t.no;
  return `<tr><td><strong>${esc(t.name)}</strong>${incumplimientos>=2?`<div class="meet-repeated">${incumplimientos} reuniones sin cobertura</div>`:''}</td><td class="num">${meetingPctLabel(t.si+t.rep,t.total)}</td><td class="num">${t.pend}</td><td class="num">${t.no}</td><td class="num">${t.rep}</td><td class="num">${t.total}</td></tr>`;
 }).join(''):'<tr><td colspan="6">No hay capitanes designados en estas reuniones.</td></tr>'}</tbody></table></div><p class="meet-note">Ordenadas por menor cobertura. Solo incluye reuniones con plazo cerrado y capitanes designados.</p></div>`:'';
 return `${periodBar}${resumen}${porReunion}${porEquipo}<p class="meet-note">Los porcentajes reflejan confirmaciones, no asistencia presencial verificada.</p>`;
}

// Estadísticas de asistencia efectiva: no se infieren ausencias de registros pendientes.
function meetingAttendancePeriodData(lista) {
 const fecha=meetingTodayChile();
 const reuniones=(lista||[]).filter(m=>m.status!=='Cancelada'&&m.date<=fecha);
 const registradas=reuniones.filter(m=>{
  const a=meetingAttendanceStats(m);return a.pres+a.aus+a.just>0;
 });
 const totals={pres:0,aus:0,just:0,pend:0,convocados:0,completados:0};
 const porSeleccion=Object.create(null),ausencias=[];
 let sumaPresentes=0;
 registradas.forEach(m=>{
  const sum=meetingAttendanceStats(m);
  sumaPresentes+=sum.pres;
  totals.pres+=sum.pres; totals.aus+=sum.aus; totals.just+=sum.just;
  totals.pend+=sum.pend;totals.convocados+=(m.invitados||[]).length;
  (m.invitados||[]).forEach(x=>{
   const name=String(x.seleccion||'').trim();if(!name)return;
   const row=porSeleccion[name]||(porSeleccion[name]={name,pres:0,aus:0,just:0,pend:0});
   const item=m.asistencia?.[name]||{};
   if(item.estado==='Presente')row.pres++;
   else if(item.estado==='Ausente'){
    row.aus++;
    ausencias.push({reunion:m.title,date:m.date,seleccion:name,persona:item.persona||x.capitan?.nombre||'No indicada'});
   }
   else if(item.estado==='Justificado')row.just++;
   else row.pend++;
  });
 });
 totals.completados=totals.pres+totals.aus+totals.just;
 const equipos=Object.values(porSeleccion).sort((a,b)=>{
  const ta=a.pres+a.aus+a.just,tb=b.pres+b.aus+b.just;
  const pa=ta?a.pres/ta:-1,pb=tb?b.pres/tb:-1;
  return pb-pa||tb-ta||a.name.localeCompare(b.name,'es');
 });
 ausencias.sort((a,b)=>b.date.localeCompare(a.date)||a.seleccion.localeCompare(b.seleccion,'es'));
 return {registradas,totals,sumaPresentes,equipos,ausencias};
}
function meetingSpecificAnalytics(m){
 const a=meetingAttendanceStats(m),c=meetingStats(m);
 const hechos=a.pres+a.aus+a.just,total=(m.invitados||[]).length;
 return `<div class="meeting-stat-detail">
   <div class="meet-metrics">
     <div class="meet-metric"><strong>${a.pres}</strong><span>Presentes</span><small>${meetingPctLabel(a.pres,hechos)} de registros completados</small></div>
     <div class="meet-metric"><strong>${a.aus}</strong><span>Ausentes sin justificar</span></div>
     <div class="meet-metric"><strong>${a.just}</strong><span>Ausencias justificadas</span></div>
     <div class="meet-metric"><strong>${a.pend}</strong><span>Sin registrar</span><small>${hechos} de ${total} verificados</small></div>
   </div>
   <div class="card meet-table-card"><h3>Confirmaciones de esta reunión</h3>
     <p class="muted small">${c.si} confirmaron asistencia · ${c.rep} anunciaron reemplazante · ${c.no} no asistirían · ${c.pend} no respondieron.</p>
   </div>
   <p class="meet-note">Confirmación y asistencia presencial son indicadores distintos. Los registros pendientes no cuentan como inasistencia injustificada.</p>
 </div>`;
}
function meetingGlobalAnalytics(){
 const d=meetingAttendancePeriodData(state.meetings), t=d.totals, count=d.registradas.length;
 const promedio=count?(d.sumaPresentes/count).toFixed(1).replace('.',','):'—';
 // No se premian selecciones sin asistencia evaluada: se excluyen los pendientes.
 const evaluados=d.equipos.filter(x=>x.pres+x.aus+x.just>0);
 const mejor=evaluados.length?evaluados[0]:null;
 const tasaMejor=mejor?meetingPctLabel(mejor.pres,mejor.pres+mejor.aus+mejor.just):'';
 const ranking=evaluados.length?`<div class="meeting-extra-section"><h3>Asistencia por selección</h3>
 <div class="scroll-table"><table class="meet-selection-table"><thead><tr><th>Selección</th><th class="num">Asistencia</th><th class="num">Presentes</th><th class="num">Sin justificar</th><th class="num">Justificadas</th><th class="num">Pendientes</th></tr></thead><tbody>
 ${d.equipos.map(x=>{const n=x.pres+x.aus+x.just;return `<tr><td><strong>${esc(x.name)}</strong></td><td class="num">${meetingPctLabel(x.pres,n)}</td><td class="num">${x.pres}</td><td class="num">${x.aus}</td><td class="num">${x.just}</td><td class="num">${x.pend}</td></tr>`;}).join('')}</tbody></table></div></div>`:'<p class="muted small">Aún no hay asistencia registrada por selección.</p>';
 const ausencias=d.ausencias.length?`<div class="meeting-extra-section"><h3>Ausencias sin justificar</h3>
 <div class="scroll-table"><table class="meet-selection-table"><thead><tr><th>Fecha</th><th>Reunión</th><th>Selección</th><th>Persona registrada</th></tr></thead><tbody>${d.ausencias.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.reunion)}</td><td>${esc(x.seleccion)}</td><td>${esc(x.persona)}</td></tr>`).join('')}</tbody></table></div></div>`:'';
 return `<section class="meeting-global-stats meeting-global-stats--simple">
   <div class="meeting-stats-header"><h2>Estadísticas</h2><span>Semestre vigente</span></div>
   <div class="meeting-stats-cards">
     <div class="meeting-stats-card"><span class="meeting-stats-card__label">Promedio de asistentes</span><strong>${promedio}</strong><small>${count?`${count} ${count===1?'reunión registrada':'reuniones registradas'}`:'Sin registros todavía'}</small></div>
     <div class="meeting-stats-card meeting-stats-card--leader"><span class="meeting-stats-card__label">Mayor asistencia</span><strong>${mejor?esc(mejor.name):'—'}</strong><small>${mejor?tasaMejor+' de asistencia verificada':'Sin registros todavía'}</small></div>
     <div class="meeting-stats-card"><span class="meeting-stats-card__label">Sin justificar</span><strong>${count?t.aus:'—'}</strong><small>${count?'Ausencias registradas':'Sin registros todavía'}</small></div>
   </div>
   <div class="meeting-stats-summary"><strong>Resumen del semestre</strong><span>${count} ${count===1?'reunión':'reuniones'} · ${t.pres} ${t.pres===1?'presente':'presentes'} · ${t.just} ${t.just===1?'justificación':'justificaciones'}</span></div>
   <details class="meeting-stats-more"><summary>Ver más estadísticas</summary>
     <div class="meeting-stats-extra">
       ${ranking}${ausencias}
       <p class="meeting-stats-note">Solo se cuentan asistencias verificadas. Las pendientes no se consideran ausencias.</p>
       <details class="meeting-detail-group meeting-confirm-history"><summary>Confirmaciones e histórico <span>Por semestre</span></summary><div class="meeting-detail-group__body">${meetingAnalytics()}</div></details>
     </div>
   </details>
 </section>`;
}

function meetingAttendancePanel(m,busy){
 if(!m)return '<div class="empty">Todavía no hay reuniones para registrar asistencia.</div>';
 const registros=m.asistencia||{},st=meetingAttendanceStats(m);
 const actual=meetingTodayChile(),cerrada=m.status==='Cancelada',futura=m.date>actual;
 const readOnly=cerrada||futura;
 const disabled=readOnly||!!busy;
 const cards=(m.invitados||[]).map((x,i)=>{
  const record=registros[x.seleccion]||{};
  const reemplazo=x.respuesta?.kind==='Reemplazante';
  const persona=record.persona|| (reemplazo?x.respuesta?.name:x.capitan?.nombre)||'';
  const correo=record.correo|| (reemplazo?x.respuesta?.email:x.capitan?.correo)||'';
  const estado=record.estado||'Pendiente';
  return `<div class="card" style="padding:15px;margin-bottom:10px">
    <div class="row between" style="gap:12px;flex-wrap:wrap"><strong>${esc(x.seleccion)}</strong>${pill(estado,estado==='Presente'?'ok':estado==='Ausente'?'bad':estado==='Justificado'?'wait':'grey')}</div>
    <p class="muted small" style="margin:8px 0">${esc(x.capitan?.nombre||'Sin capitán designado')}${reemplazo?' · Reemplazante anunciado: '+esc(x.respuesta?.name||''):' · '+esc(x.respuesta?.kind||'Sin confirmación')}</p>
    ${field('Asistencia efectiva','asEstado'+i,sel('asEstado'+i,'estado'+i,[['Pendiente','Sin registrar'],['Presente','Presente'],['Ausente','Ausente'],['Justificado','Ausencia justificada']],estado))}
    <div class="two" style="margin-top:8px">${field('Persona registrada (opcional)','asPersona'+i,inp('asPersona'+i,'persona'+i,'Nombre completo',persona,'text','maxlength="100"'))}${field('Correo (opcional)','asCorreo'+i,inp('asCorreo'+i,'correo'+i,'correo@usach.cl',correo,'email','maxlength="120"'))}</div>
   </div>`;
 }).join('');
 return `<div class="card"><div class="card-head"><div><h2>Asistencia · ${esc(m.title)}</h2><p class="muted small">${esc(m.date)} · ${esc(m.time)} · ${esc(m.place)}</p></div>${button('Actualizar','reloadMeetings','ghost sm')}</div>
   <p class="muted small" style="margin-bottom:16px">Este registro es independiente de las confirmaciones. Andrés puede marcar quién estuvo realmente presente.</p>
   <div class="rsvp-summary"><div><strong>${st.pres}</strong><span>Presentes</span></div><div><strong>${st.aus}</strong><span>Ausentes</span></div><div><strong>${st.just}</strong><span>Justificados</span></div><div><strong>${st.pend}</strong><span>Sin registrar</span></div></div>
   ${readOnly?`<div class="callout orange" style="margin:14px 0">${cerrada?'Reunión cancelada: registro de solo lectura.':'La asistencia podrá registrarse a partir del día de esta reunión.'}</div>`:''}
   <form id="meetingAttendanceForm" class="forms" style="margin-top:18px">
     ${cards}
     <button type="submit" class="btn" ${disabled?'disabled':''}>${icon('check')} Guardar asistencia de la reunión</button>
   </form>
  </div>`;
}
function meetingConfirmationPanel(m){
 if(!m)return '<div class="empty">Selecciona una reunión para ver sus confirmaciones.</div>';
 const s=meetingStats(m);
 return `<div class="meeting-confirmations">
   <div class="rsvp-summary"><div><strong>${s.si}</strong><span>Confirmó capitán</span></div><div><strong>${s.no}</strong><span>No asistirán</span></div><div><strong>${s.rep}</strong><span>Reemplazantes</span></div><div><strong>${s.pend}</strong><span>Pendientes</span></div></div>
   <p class="muted small" style="margin:14px 0">${s.sin} selecciones todavía no tienen capitán designado. Solo los capitanes vigentes pueden confirmar desde su portal.</p>
   <div class="scroll-table"><table class="table"><thead><tr><th>Selección</th><th>Capitán</th><th>Confirmación</th><th>Reemplazante</th></tr></thead><tbody>${(m.invitados||[]).map(x=>`<tr><td>${esc(x.seleccion)}</td><td>${esc(x.capitan?.nombre||'Sin designar')}</td><td>${x.capitan?pill(x.respuesta?.kind||'Pendiente',x.respuesta?.kind==='Asistiré'?'ok':x.respuesta?.kind==='No asistiré'?'bad':x.respuesta?.kind==='Reemplazante'?'wait':'grey'):pill('Sin capitán','grey')}</td><td>${esc(x.respuesta?.name||'—')}${x.respuesta?.email?`<div class="muted mini">${esc(x.respuesta.email)}</div>`:''}</td></tr>`).join('')}</tbody></table></div>
   <form class="forms" id="meetingMinutesForm" style="margin-top:20px">
    <h3>Acuerdos de la reunión</h3><textarea class="input" name="acuerdos" maxlength="900" rows="4" placeholder="Registra los acuerdos principales.">${esc(m.acuerdos||'')}</textarea>
    <button class="btn" type="submit" ${state.meetingBusy?'disabled':''}>Guardar acuerdos</button>
   </form>
 </div>`;
}
function meetingExistingCard(q){
 const confirmation=meetingStats(q),attendance=meetingAttendanceStats(q);
 const selected=state.openMeeting===q.id;
 const detailId=encodeURIComponent(q.id);
 return `<article class="meeting-list-item">
   <div class="meeting-list-item__head"><span class="itemicon orange">${icon('calendar')}</span>
     <div class="meeting-list-item__copy"><h3>${esc(q.title)}</h3><p>${esc(q.date)} · ${esc(q.time)} · ${esc(q.place)}</p>
       <div class="meeting-list-item__badges">${meetingStatus(q)}<span class="meeting-mini-stat">${confirmation.si+confirmation.rep} confirmados</span><span class="meeting-mini-stat">${attendance.pres} presentes</span></div>
     </div>
     <div class="meeting-list-item__open">${button(selected?'Cerrar detalles':'Ver detalles',`openMeeting:${detailId}`,selected?'ghost sm':'alt sm')}</div>
   </div>
   ${selected?`<div class="meeting-list-item__detail">
      <p class="muted small">Convocatoria a todos los capitanes${q.deadline?' · Confirmar hasta '+esc(q.deadline):''}</p>
      ${q.agenda?`<div class="meeting-agenda"><strong>Temario</strong><p>${esc(q.agenda)}</p></div>`:''}
      <div class="meeting-management-actions">
         ${q.status!=='Cancelada'?button('Editar reunión',`editMeeting:${detailId}`,'ghost sm'):''}
         ${q.status==='Programada'?button('Cancelar reunión',`cancelMeeting:${detailId}`,'warn sm'):q.status==='Cancelada'?button('Reactivar reunión',`restoreMeeting:${detailId}`,'ghost sm'):''}
         ${button('Eliminar reunión',`removeMeeting:${detailId}`,'danger sm')}
      </div>
      <div class="meeting-detail-groups">
        <details class="meeting-detail-group" open><summary>Confirmaciones <span>${confirmation.si+confirmation.rep} confirmados · ${confirmation.pend} pendientes</span></summary><div class="meeting-detail-group__body">${meetingConfirmationPanel(q)}</div></details>
        <details class="meeting-detail-group"><summary>Asistencia <span>${attendance.pres} presentes · ${attendance.pend} sin registrar</span></summary><div class="meeting-detail-group__body">${meetingAttendancePanel(q,state.meetingBusy)}</div></details>
        <details class="meeting-detail-group"><summary>Estadísticas de esta reunión <span>${meetingPctLabel(attendance.pres,attendance.pres+attendance.aus+attendance.just)} asistencia entre registros completados</span></summary><div class="meeting-detail-group__body">${meetingSpecificAnalytics(q)}</div></details>
      </div>
    </div>`:''}
 </article>`;
}
function meetings(){
 const edit=state.meetingEdit?state.meetings.find(x=>x.id===state.meetingEdit):null;
 const busy=state.meetingBusy?' disabled':'';
 const box=state.meetingLoading?'<div class="card"><p class="muted small">Cargando reuniones...</p></div>':state.meetingError?`<div class="card"><div class="callout orange">${esc(state.meetingError)}</div><div class="actions" style="margin-top:12px">${button('Reintentar','reloadMeetings','alt sm')}</div></div>`:'';
 const form=`<div class="card meeting-program-form"><h2>${edit?'Editar reunión':'Programar reunión'}</h2><p class="muted small">Define la convocatoria, fecha, lugar y temario de la reunión.</p><form class="forms" id="meetingForm">
 ${field('Título','mTitle',inp('mTitle','title','Ej.: Coordinación de selecciones',edit?.title||'','text','required maxlength="120"'))}
 <div class="two">${field('Fecha','mDate',inp('mDate','date','',''+(edit?.date||''),'date','required'))}${field('Hora','mTime',inp('mTime','time','',edit?.time||'','time','required'))}</div>
 ${field('Lugar o enlace de reunión','mPlace',inp('mPlace','place','Sala, edificio o enlace HTTPS',edit?.place||'','text','required maxlength="180"'))}
 ${field('Confirmar hasta (opcional)','mDeadline',inp('mDeadline','deadline','',edit?.deadline||'','date'))}
 ${field('Temario','mAgenda',area('mAgenda','agenda','Temas de la reunión',edit?.agenda||''))}
 <div class="actions"><button type="submit" class="btn" ${busy}>${edit?'Guardar cambios':'Crear reunión'}</button>${edit?button('Cancelar edición','clearMeetingEdit','ghost sm'):''}</div>
 </form></div>`;
 const list=`<div class="meeting-existing">
  <div class="card-head"><div><h2>Reuniones existentes</h2><p class="muted small">Abre una reunión para revisar sus confirmaciones y registrar asistencia.</p></div>${button('Actualizar','reloadMeetings','ghost sm')}</div>
  <div class="meeting-existing-list">${state.meetings.length?state.meetings.map(meetingExistingCard).join(''):'<div class="card"><div class="empty">Todavía no hay reuniones. Puedes crear la primera desde Programar reunión.</div></div>'}</div>
 </div>`;
 return `${box}<div class="tabs meeting-main-tabs" role="group" aria-label="Vista de reuniones"><button type="button" data-meeting-section="programar" class="tab ${state.meetingSection==='programar'?'active':''}">Programar reunión</button><button type="button" data-meeting-section="existentes" class="tab ${state.meetingSection==='existentes'?'active':''}">Reuniones existentes</button><button type="button" data-meeting-section="estadisticas" class="tab ${state.meetingSection==='estadisticas'?'active':''}">Estadísticas</button></div>${state.meetingSection==='programar'?form:state.meetingSection==='existentes'?list:meetingGlobalAnalytics()}`;
}

let meetingReq=0;
function applyMeetingsData(data){
 state.historyLoaded=false;state.meetingSemestre=data?.semestre||'';state.captainSync=data?.sincronizacion||state.captainSync;
 state.meetings=Array.isArray(data?.reuniones)?data.reuniones:[];
 state.meetingLoading=false;state.meetingBusy=false;state.meetingError='';state.meetingLoadStarted=true;
 if(state.openMeeting&&!state.meetings.some(x=>x.id===state.openMeeting))state.openMeeting='';
 if(isMeetingsView()||state.view==='inicio'||state.view==='configuracion')render();
}
function meetingsRpc(method,args,done){
 const formId={guardarReunionFuncionario:'meetingForm',guardarAsistenciaReunionFuncionario:'meetingAttendanceForm',guardarAcuerdosReunionFuncionario:'meetingMinutesForm'}[method];
 const savedForm=formId&&document.getElementById(formId);
 const savedDraftKey=savedForm?.dataset.portalDraftKey||'';
 if(method==='guardarReunionFuncionario'&&args[0].id)args[0].version=savedForm?.dataset.recordVersion||state.meetings.find(x=>x.id===args[0].id)?.version||'';
 if(['guardarAsistenciaReunionFuncionario','guardarAcuerdosReunionFuncionario','cambiarEstadoReunionFuncionario','eliminarReunionFuncionario'].includes(method))args.push(savedForm?.dataset.recordVersion||state.meetings.find(x=>x.id===args[0])?.version||'');
 if(state.meetingBusy)return;
 if(!window.google||!google.script||!google.script.run){
   if(state.meetingLoading){state.meetingError='No está disponible la conexión con el portal.';state.meetingLoading=false;if((isMeetingsView()||['inicio','configuracion'].includes(state.view)))render();}
   else toast('No está disponible la conexión con el portal.');return;
 }
 state.meetingBusy=true;const request=++meetingReq;
 const wasLoading=state.meetingLoading;
 const fail=(message)=>{if(request!==meetingReq)return;state.meetingBusy=false;
   if(wasLoading){state.meetingLoading=false;state.meetingError=PortalUI.text({code:message.replace(/^Error:\s*/,'')});if((isMeetingsView()||['inicio','configuracion'].includes(state.view)))render();}
   else {if(isMeetingsView())render();PortalUI.notice({code:message.replace(/^Error:\s*/,''),context:{method,args}});toast(PortalUI.text({code:message.replace(/^Error:\s*/, '')}));} // No reconstruir el formulario: conserva lo escrito en un error.
 };
 const timeout=window.setTimeout(()=>fail('La conexión tardó demasiado. Tu borrador se conserva; reintenta la misma solicitud para comprobar el resultado.'),(window.PORTAL_PAGES_CONFIG?.tiempos?.[method==='listarReunionesFuncionario'?'lectura':'escritura']||45000));
 try{const run=google.script.run.withSuccessHandler(info=>{window.clearTimeout(timeout);if(request!==meetingReq)return;state.meetingBusy=false;if(savedForm){PortalUI.clear(savedForm);const current=document.getElementById(formId);if(current?.dataset.portalDraftKey===savedDraftKey)PortalUI.clear(current);}applyMeetingsData(info);if(done)done(info);}).withFailureHandler(err=>{window.clearTimeout(timeout);fail(String(err?.code||err?.message||'No se completó la operación.'));});
  // Apps Script no garantiza Function.prototype.apply en sus métodos proxy.
  // Llamar por nombre con argumentos extendidos y detectar despliegues antiguos.
  if(typeof run[method]!=='function')throw new Error('Esta operación no está disponible. Actualiza el portal y vuelve a intentarlo.');
  run[method](...(args||[]));}
 catch(err){window.clearTimeout(timeout);fail(String(err?.message||err));}
}
function loadMeetingsAdmin(){state.meetingLoadStarted=true;state.meetingLoading=true;state.meetingError='';if(isMeetingsView()||state.view==='inicio'||state.view==='configuracion')render();meetingsRpc('listarReunionesFuncionario',[]);}
function actividadAhoraClienteChile(){
  const partes=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const m={};partes.forEach(p=>m[p.type]=p.value);return m.year+'-'+m.month+'-'+m.day+'T'+m.hour+':'+m.minute;
}
function actividadFechaVisible(v){
  const fecha=new Date(v);return isNaN(fecha.getTime())?'':fecha.toLocaleString('es-CL',{timeZone:'America/Santiago',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
function notifications(){
  const pestañas=[['actividad','Actividad'],['notificacion','Notificaciones'],['error','Errores']];
  const seleccion=state.actividadSection;
  const items=(state.actividadItems||[]).filter(x=>seleccion==='actividad'||x.categoria===seleccion);
  const body=state.actividadLoading?'<div class="empty">Cargando actividad…</div>':state.actividadError?`<div class="callout orange">${esc(state.actividadError)}</div>`:items.length?items.map(x=>`<div class="listitem activity-item"><span class="itemicon ${x.categoria==='error'?'orange':''}">${icon(x.categoria==='error'?'alert':x.categoria==='notificacion'?'mail':'clock')}</span><div class="ltext"><strong>${esc(x.accion)}</strong><p>${esc(x.modulo)}${x.detalle?' · '+esc(x.detalle):''}</p><small>${esc(actividadFechaVisible(x.fecha))}${x.actor?' · '+esc(x.actor):''}</small></div>${x.id?`<button type="button" class="activity-delete" data-action="deleteActivity:${encodeURIComponent(x.id)}" aria-label="Eliminar registro de actividad" title="Quitar registro del historial" ${state.actividadDeletingId===x.id?'disabled':''}>×</button>`:''}</div>`).join(''):'<div class="empty">Todavía no hay registros.</div>';
  return `${header('','Actividad','Consulta los movimientos, notificaciones y errores del sistema.')}<div class="activity-toolbar"><div class="tabs">${pestañas.map(([id,t])=>`<button type="button" class="tab ${seleccion===id?'active':''}" data-actividad-tab="${id}">${t}</button>`).join('')}</div>${button('Actualizar','reloadActividad','ghost sm')}</div><div class="card"><div class="list">${body}</div></div>`;
}
function loadActividadAdmin(){
  if(!window.google||!google.script||!google.script.run){state.actividadLoading=false;state.actividadError='Esta opción necesita Apps Script.';render();return;}
  state.actividadStarted=true;state.actividadLoading=true;state.actividadError='';if(state.view==='notificaciones'||state.view==='inicio')render();
  google.script.run.withSuccessHandler(function(datos){state.actividadLoading=false;state.actividadItems=Array.isArray(datos)?datos:[];if(state.view==='notificaciones')render();})
    .withFailureHandler(function(err){state.actividadLoading=false;state.actividadError=String(err&&err.message||'No se pudo consultar la actividad.');if(state.view==='notificaciones'||state.view==='inicio')render();}).listarActividadFuncionario();
}
function eliminarRegistroActividad(id){
  const item=(state.actividadItems||[]).find(x=>String(x.id||'')===String(id||''));
  if(!item||state.actividadDeletingId)return;
  const resumen=[item.accion,item.modulo].filter(Boolean).join(' · ');
  if(!window.confirm('¿Quitar este registro del historial?\n\n'+resumen+'\n\nEsto solo quita la entrada de Actividad; no elimina reuniones, servicios, historiales ni marcas de control.'))return;
  if(!window.google||!google.script||!google.script.run){toast('No se pudo conectar con Apps Script.');return;}
  state.actividadDeletingId=id;
  if(state.view==='notificaciones')render();
  google.script.run.withSuccessHandler(function(resultado){
    state.actividadDeletingId='';
    if(resultado&&resultado.eliminado===true){
      state.actividadItems=(state.actividadItems||[]).filter(x=>String(x.id||'')!==String(id));
      if(state.view==='notificaciones')render();
      toast('Registro eliminado del historial.');
    }else{
      loadActividadAdmin();
      toast('El registro ya no estaba disponible.');
    }
  }).withFailureHandler(function(err){
    state.actividadDeletingId='';
    if(state.view==='notificaciones')render();
    toast(String(err&&err.message||'No se pudo eliminar el registro.'));
  }).eliminarActividadFuncionario(id);
}
function registrarErrorPanel(modulo,err){
  if(!window.google||!google.script||!google.script.run)return;
  const detalle=String(err&&err.message||err||'Error').slice(0,220);
  try{google.script.run.withFailureHandler(function(){}).registrarErrorActividadFuncionario(modulo,detalle)}catch(ignore){}
}
function estadoModulosConfiguracion(){return [['Nómina',state.roster.statusLoading,state.roster.statusError,state.roster.activeStatus?.activa,'nominas'],['Servicios',state.servicesLoading,state.servicesError,!state.servicesError,'servicios'],['Capitanes',state.meetingLoading,state.meetingError,!state.meetingError,'capitanes']].map(([nombre,cargando,error,ok,pagina])=>`<div class="settings-status-row"><span>${esc(nombre)}</span><span>${estadoConexionInicio(cargando,error,ok)}</span><button type="button" class="btn ghost sm" data-view="${pagina}">Abrir</button></div>`).join('');}
function cargarResumenInicio(){if(!window.google?.script?.run)return;if(!state.meetingLoadStarted&&!state.meetingBusy)loadMeetingsAdmin();if(!state.actividadStarted&&!state.actividadLoading)loadActividadAdmin();}
function refrescarResumenInicio(){if(!window.google?.script?.run){toast('Vuelve a abrir el portal para actualizar.');return;}if(!state.meetingBusy)loadMeetingsAdmin();loadActividadAdmin();loadAdminServices();state.roster.statusLoading=true;state.roster.statusError='';google.script.run.withSuccessHandler(info=>{state.roster.activeStatus=info;state.roster.statusLoading=false;render();}).withFailureHandler(err=>{state.roster.statusLoading=false;state.roster.statusError=String(err?.message||'No se pudo consultar la nómina.');render();}).obtenerEstadoNominaActiva();}
function recargarAdministradores(){
  if(!window.google||!google.script||!google.script.run){state.adminError='No está disponible la conexión con el portal.';render();return;}
  state.adminStarted=true;state.adminLoading=true;state.adminError='';if(state.view==='configuracion')render();
  google.script.run.withSuccessHandler(updateAdminState)
    .withFailureHandler(err=>{state.adminLoading=false;state.adminError=String(err&&err.message||'No se pudieron consultar los administradores.');if(state.view==='configuracion')render();})
    .listarAdministradoresPortal();
}
function settings(){return `${header('','Configuración','Accesos y estado del portal.')}
  <div class="grid cols2 settings-grid">
    <div class="card">
      <div class="card-head"><h2>Administradores</h2>${button('Actualizar','reloadAdmins','ghost sm',state.adminBusy?'disabled':'')}</div>
      ${state.adminError?`<div class="callout orange" role="alert">${esc(state.adminError)}</div>`:''}
      <div class="list settings-admin-list">${state.adminLoading?'<div class="empty">Consultando administradores…</div>':!state.admins.length?'<div class="empty">No hay administradores disponibles.</div>':state.admins.map(a=>`<div class="settings-admin-row"><span class="itemicon">${icon('shield')}</span><span class="settings-admin-info"><strong>${esc(a.email)}</strong>${a.email===state.adminCurrentEmail?'<small>Tu cuenta</small>':''}</span>${a.email!==state.adminCurrentEmail?button('Retirar',`removeAdmin:${encodeURIComponent(a.email)}`,'danger sm',state.adminBusy?'disabled':''):''}</div>`).join('')}</div>
      <form class="forms settings-add-form" id="adminForm">${field('Correo institucional','aEmail',inp('aEmail','email','funcionario@usach.cl','','email','required'))}<button type="submit" class="btn alt" ${state.adminBusy||state.adminLoading?'disabled':''}>Agregar administrador</button></form>
    </div>
    <div class="card">
      <div class="card-head"><h2>Estado del portal</h2>${button('Actualizar','refreshDashboard','ghost sm')}</div>
      <div class="settings-status-list">${estadoModulosConfiguracion()}</div>
    </div>
  </div>`}

function validateUrl(s){try{let u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!!u.hostname}catch{return false}}
function validateServiceUrl(s){if(!s)return true;try{let u=new URL(s);return u.protocol==='https:'&&!!u.hostname}catch{return false}}
function demoUrl(s){return /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]+(?:\/|$)/.test(s)}
function updateAdminState(info){
  state.adminVersion=info?.version||'';
  state.admins=(Array.isArray(info&&info.correos)?info.correos:[]).map(email=>({email:String(email||'').trim().toLowerCase()}));
  state.adminCurrentEmail=String(info&&info.actual||'').trim().toLowerCase();
  state.adminLoading=false;state.adminBusy=false;state.adminError='';
  if(state.view==='configuracion')render();
}
// La carga nunca debe quedar detenida sin respuesta ni depender del orden de otras llamadas.
let servicesLoadSeq = 0;
let servicesLoadTimer = null;
let servicesLoadStarted = false;
function serviceLoadFailure(err){
  const message=String(err&&err.message||err||'');
  if(/function not found|script function not found|no existe.*funci[oó]n|is not a function/i.test(message)){
    return 'La versión publicada no tiene la función de servicios. Reemplaza AdminServer.gs y publica una Nueva versión de la implementación.';
  }
  if(/no autorizado|acceso denegado|permission|permiso/i.test(message)){
    return 'No se pudo verificar tu permiso administrativo para leer los servicios. Comprueba el acceso de tu cuenta y la implementación.';
  }
  return message ? 'No se pudieron cargar los servicios: '+message : 'No se pudieron cargar los servicios. Revisa la implementación del servidor.';
}
function loadAdminServices(){
  const request=++servicesLoadSeq;
  servicesLoadStarted=true;
  if(servicesLoadTimer)clearTimeout(servicesLoadTimer);
  servicesLoadTimer=null;
  state.servicesLoading=true;
  state.servicesError='';
  if(state.view==='servicios')render();
  if(!window.google||!google.script||!google.script.run){
    state.servicesLoading=false;
    state.servicesError='No está disponible la conexión con el portal. Recarga la página o abre el portal desde la implementación publicada.';
    if(state.view==='servicios')render();
    return;
  }
  const endLoad=function(error,info){
    if(request!==servicesLoadSeq)return;
    if(servicesLoadTimer)clearTimeout(servicesLoadTimer);
    servicesLoadTimer=null;
    state.servicesLoading=false;
    if(error){state.servicesError=serviceLoadFailure(error);}
    else if(!info||!Array.isArray(info.servicios)){
      state.servicesError='El servidor devolvió una respuesta inválida. Comprueba que AdminServer.gs esté actualizado.';
    }else{
      state.services=info.servicios;
      state.servicesError='';
    }
    if(state.view==='servicios'||state.view==='configuracion'||state.view==='inicio')render();
  };
  // La llamada de Apps Script no dispone de timeout nativo.
  servicesLoadTimer=setTimeout(function(){
    if(request!==servicesLoadSeq||!state.servicesLoading)return;
    endLoad(new Error('El servidor no respondió. Comprueba que AdminServer.gs esté publicado en la misma versión y revisa las ejecuciones de «listarServiciosAdmin» en Apps Script.'));
  },12000);
  try{
    google.script.run.withSuccessHandler(function(info){endLoad(null,info);})
      .withFailureHandler(function(err){endLoad(err);})
      .listarServiciosAdmin();
  }catch(err){endLoad(err);}
}
function saveAdminService(payload,form){
  if(!payload.id)payload.creationToken=form?.dataset.portalCreationToken;
  if(payload.id)payload.version=form?.dataset.recordVersion||state.services.find(x=>x.id===payload.id)?.version||'';
  if(state.servicesBusy)return;
  if(!window.google||!google.script||!google.script.run){toast('Vuelve a abrir el portal para guardar los servicios.');return;}
  state.servicesBusy=true;
  if(form)form.querySelectorAll('input,textarea,button').forEach(control=>control.disabled=true);
  google.script.run.withSuccessHandler(function(info){
    state.services=Array.isArray(info&&info.servicios)?info.servicios:[];
    state.servicesLoading=false;state.servicesBusy=false;state.servicesError='';
    PortalUI.clear(form);if(state.view==='servicios'){const current=document.querySelector(payload.id?'form[data-service-form="'+payload.id+'"]':'#addServiceForm');if(current)PortalUI.clear(current);render();}
    toast('Servicio guardado correctamente.');
  }).withFailureHandler(function(err){
    state.servicesBusy=false;
    if(form)form.querySelectorAll('input,textarea,button').forEach(control=>control.disabled=false);const current=payload.id?Array.from(document.querySelectorAll('form[data-service-form]')).find(f=>f.dataset.serviceForm===payload.id):document.getElementById('addServiceForm');if(current)current.querySelectorAll('input,textarea,button').forEach(control=>control.disabled=false);
    PortalUI.notice({code:String(err?.code||err?.message||'No se pudo guardar el servicio.').replace(/^Error:\s*/,''),context:{method:'guardarServicioPortal',args:[payload]}});
  }).guardarServicioPortal(payload);
}
function deleteAdminService(id){
  if(state.servicesBusy)return;
  const item=state.services.find(service=>service.id===id);
  if(!item||!window.confirm('¿Eliminar «'+item.name+'»? Dejará de aparecer en el portal y esta acción no se puede deshacer.'))return;
  if(!window.google||!google.script||!google.script.run){toast('Vuelve a abrir el portal para eliminar servicios.');return;}
  state.servicesBusy=true;
  google.script.run.withSuccessHandler(function(info){
    state.services=Array.isArray(info&&info.servicios)?info.servicios:[];
    state.servicesBusy=false;state.servicesLoading=false;state.servicesError='';
    if(state.view==='servicios')render();
    toast('Servicio eliminado.');
  }).withFailureHandler(function(err){state.servicesBusy=false;PortalUI.notice({code:String(err?.code||err?.message||'No se pudo eliminar el servicio.').replace(/^Error:\s*/,''),context:{method:'eliminarServicioPortal',args:[id]}});}).eliminarServicioPortal(id,item.version);
}

function runAdminUpdate(method,email){
  if(!window.google||!google.script||!google.script.run){state.adminError='Vuelve a abrir el portal.';render();return;}
  state.adminBusy=true;state.adminError='';if(state.view==='configuracion')render();
  const runner=google.script.run.withSuccessHandler(function(info){PortalUI.clear('adminForm');updateAdminState(info);toast('Administradores actualizados.');}).withFailureHandler(function(err){state.adminBusy=false;const code=String(err?.code||err?.message||'No se pudo actualizar el administrador.').replace(/^Error:\s*/,'');state.adminError=PortalUI.text({code});PortalUI.notice({code,context:{method,args:[email]}});if(state.view==='configuracion')render();});
  if(method==='agregarAdministradorPortal')runner.agregarAdministradorPortal(email,state.adminVersion);
  else if(method==='quitarAdministradorPortal')runner.quitarAdministradorPortal(email,state.adminVersion);
}










function doAction(act){if(captainSyncAction(act))return;if(mailAction(act))return;if(['reloadMeetings','refreshDashboard'].includes(act))mailLoad();if(state.mailReview&&/^(editMeeting:|clearMeetingEdit)/.test(act))mailClose();if(act.startsWith('deleteActivity:')){eliminarRegistroActividad(decodeURIComponent(act.slice('deleteActivity:'.length)));return;}if(act==='reloadHistoricalStats'){loadHistoricalStats();return;}if(act==='refreshDashboard'){refrescarResumenInicio();return;}if(act==='reloadAdmins'){recargarAdministradores();return;}if(act==='goMeetings'){setView('reuniones');return;}if(act==='activateRoster'){const x=state.roster;if(!x.preview||!x.preview.puedeActivarse||x.activating)return;const cambio=x.activeStatus&&x.activeStatus.activa&&x.activeStatus.semestre!==x.period;const pregunta=cambio?'¿Activar '+x.period+'? Se actualizará la nómina de acceso y comenzarán las designaciones y reuniones de ese semestre. El historial anterior se conserva.':'¿Activar esta nómina para verificar el acceso de los deportistas?';if(!window.confirm(pregunta))return;if(!window.google||!google.script||!google.script.run){toast('Vuelve a abrir el portal para activar la nómina.');return;}x.activating=true;x.error='';render();google.script.run.withSuccessHandler(function(result){x.activating=false;x.activation=result;x.activeStatus={activa:true,semestre:result.semestre};if(state.view==='nominas'||state.view==='inicio')render();toast('Nómina activada para la verificación del portal estudiantil.');}).withFailureHandler(function(err){x.activating=false;x.error=(err&&err.message)||'No se pudo activar la nómina.';if(state.view==='nominas')render();toast('No se pudo activar la nómina.');}).activarNominaFuncionario(x.url,x.period);return;}




if(act==='historial'){setView('notificaciones');return;}if(act==='reloadActividad'){loadActividadAdmin();return;}if(act==='resetRoster'){if(state.roster.loading)return;rosterUrlTouched=true;state.roster={url:state.roster.url,period:state.roster.period||'2026-2',preview:null,loading:false,activating:false,error:'',activation:null,activeStatus:state.roster.activeStatus};toast('Vista previa limpiada. El enlace oficial permanece guardado en el proyecto. No se modificó el Google Sheets.');render();return;}





if(act.startsWith('openMeeting:')){const id=decodeURIComponent(act.slice('openMeeting:'.length));state.openMeeting=state.openMeeting===id?'':id;state.meetingSection='existentes';render();return;}
if(act.startsWith('responses:')||act.startsWith('attendance:')){state.openMeeting=act.split(':').slice(1).join(':');state.meetingSection='existentes';render();return;}
if(act.startsWith('editMeeting:')){state.meetingEdit=decodeURIComponent(act.slice('editMeeting:'.length));state.meetingSection='programar';render();window.scrollTo({top:0,behavior:'instant'});return;}
if(act==='clearMeetingEdit'){PortalUI.clear('meetingForm');state.meetingEdit=null;render();return;}

if(act==='reloadMeetings'){loadMeetingsAdmin();return;}
if(act.startsWith('cancelMeeting:')){const id=act.slice('cancelMeeting:'.length);if(!window.confirm('¿Cancelar esta reunión? Desaparecerá como convocatoria activa para confirmar.'))return;meetingsRpc('cambiarEstadoReunionFuncionario',[id,'Cancelar'],()=>toast('Reunión cancelada.'));return;}
if(act.startsWith('restoreMeeting:')){meetingsRpc('cambiarEstadoReunionFuncionario',[act.slice('restoreMeeting:'.length),'Reactivar'],()=>toast('Reunión reactivada.'));return;}
if(act.startsWith('removeMeeting:')){const id=act.slice('removeMeeting:'.length);if(!window.confirm('¿Eliminar esta reunión y todas sus confirmaciones? Esta acción no se puede deshacer.'))return;meetingsRpc('eliminarReunionFuncionario',[id],()=>{state.meetingEdit=null;toast('Reunión eliminada.');});return;}
if(act.startsWith('deleteService:')){deleteAdminService(decodeURIComponent(act.slice('deleteService:'.length)));return;}if(act==='reloadServices'){loadAdminServices();if(state.view==='servicios')render();return;}if(act.startsWith('removeAdmin:')){const email=decodeURIComponent(act.slice('removeAdmin:'.length));if(state.adminBusy||!email||!state.admins.some(a=>a.email===email))return;if(!window.confirm('¿Retirar el acceso administrativo de '+email+'?'))return;runAdminUpdate('quitarAdministradorPortal',email);return;}}
function submit(form,e){if(form.dataset.mailReviewKey){mailSave(form);return;}const d=new FormData(form);const kind=e.submitter?.value||'';if(form.id==='rosterForm'){const url=String(d.get('url')||'').trim(),period=String(d.get('period')||'');if(state.roster.loading)return;if(!demoUrl(url)){toast('Pega un enlace válido de Google Sheets.');return;}state.roster={url,period,preview:null,loading:true,activating:false,error:'',activation:null,activeStatus:state.roster.activeStatus};render();if(!window.google||!google.script||!google.script.run){state.roster.loading=false;state.roster.error='Vuelve a abrir el portal para consultar el documento.';render();return;}google.script.run.withSuccessHandler(function(info){state.roster.loading=false;state.roster.preview=info;state.roster.error='';if(state.view==='nominas')render();toast('Nómina revisada.');}).withFailureHandler(function(err){state.roster.loading=false;state.roster.preview=null;state.roster.error=(err&&err.message)||'Error al consultar el documento.';if(state.view==='nominas')render();toast('No fue posible leer la nómina.');}).previsualizarNominaFuncionario(url,period);return;}

if(form.hasAttribute('data-service-form')){const s=state.services.find(x=>x.id===form.getAttribute('data-service-form'));if(!s)return;const name=String(d.get('name')||'').trim(),description=String(d.get('description')||'').trim(),url=String(d.get('url')||'').trim();if(!name){toast('Escribe un nombre para el servicio.');return;}if(!validateServiceUrl(url)){toast('El enlace debe comenzar con https://.');return;}saveAdminService({id:s.id,name,description,url,active:d.get('active')==='on',icon:s.icon||'link'},form);return;}
if(form.id==='addServiceForm'){const name=String(d.get('name')||'').trim(),description=String(d.get('description')||'').trim(),url=String(d.get('url')||'').trim();if(!name){toast('Indica un nombre para el servicio.');return;}if(!validateServiceUrl(url)){toast('El enlace debe comenzar con https://.');return;}saveAdminService({name,description,url,active:true,icon:'link'},form);return;}



if(form.id==='meetingAttendanceForm'){
 const m=state.meetings.find(x=>x.id===state.openMeeting);
 if(!m){toast('Selecciona una reunión.');return;}
 if(m.status==='Cancelada'||m.date>meetingTodayChile()){toast('No puedes registrar la asistencia de esta reunión.');return;}
 const entradas=(m.invitados||[]).map((x,i)=>({
  seleccion:x.seleccion,estado:String(d.get('estado'+i)||'Pendiente'),
  persona:String(d.get('persona'+i)||'').trim(),correo:String(d.get('correo'+i)||'').trim()
 }));
 meetingsRpc('guardarAsistenciaReunionFuncionario',[m.id,entradas],()=>toast('Asistencia registrada correctamente.'));
 return;
}
if(form.id==='meetingMinutesForm'){
 const id=state.openMeeting;if(!id)return;
 meetingsRpc('guardarAcuerdosReunionFuncionario',[id,String(d.get('acuerdos')||'').trim()],()=>toast('Acuerdos guardados.'));
 return;
}
if(form.id==='meetingForm'){
 const entry={creationToken:state.meetingEdit?undefined:form.dataset.portalCreationToken,id:state.meetingEdit||'',title:String(d.get('title')||'').trim(),date:String(d.get('date')||''),time:String(d.get('time')||''),place:String(d.get('place')||'').trim(),deadline:String(d.get('deadline')||''),agenda:String(d.get('agenda')||'').trim(),selection:'todas'};
 if(!entry.title||!entry.date||!entry.time||!entry.place){toast('Completa título, fecha, hora y lugar.');return;}
 if(entry.deadline&&entry.deadline>entry.date){toast('El plazo de confirmación debe ser anterior o igual a la reunión.');return;}
 if(state.meetingEdit){const old=state.meetings.find(x=>x.id===state.meetingEdit);if(old&&(old.date!==entry.date||old.time!==entry.time||old.place!==entry.place)&&old.invitados.some(x=>x.respuesta)){if(!window.confirm('Cambiar fecha, hora o lugar borrará las confirmaciones anteriores. ¿Continuar?'))return;}}
 meetingsRpc('guardarReunionFuncionario',[entry],function(){state.meetingEdit=null;state.meetingSection='existentes';render();toast(entry.id?'Reunión actualizada.':'Reunión creada.');});return;
}
if(form.id==='adminForm'){const email=String(d.get('email')||'').trim().toLowerCase();if(!/^[^\s@]+@usach\.cl$/.test(email)){toast('Ingresa un correo @usach.cl válido.');return;}if(state.adminBusy||state.adminLoading)return;if(state.admins.some(a=>a.email===email)){toast('Ese funcionario ya es administrador.');return;}runAdminUpdate('agregarAdministradorPortal',email);return;}}
function change(e){const t=e.target;if(t.id==='rosterPeriod'){if(t.value!==state.roster.period){state.roster.period=t.value;state.roster.url='';state.roster.preview=null;state.roster.error='';rosterUrlTouched=true;render();}return;}if(t.id==='historyPeriod'){state.historyPeriod=t.value;render();}}
function click(e){const b=e.target.closest('[data-mobile-menu],[data-mobile-close],[data-view],[data-action],[data-meeting-section],[data-actividad-tab]');if(!b)return;if(b.hasAttribute('data-mobile-menu')){openMobileMenu();return;}if(b.hasAttribute('data-mobile-close')){closeMobileMenu();return;}if(b.dataset.actividadTab){state.actividadSection=b.dataset.actividadTab;render();return;}if(b.dataset.view){setView(b.dataset.view);return;}if(b.dataset.action){doAction(b.dataset.action);return;}if(b.dataset.meetingSection){mailClose();state.meetingSection=b.dataset.meetingSection;render();if(state.meetingSection==='estadisticas'&&!state.historyLoaded)loadHistoricalStats();return;}}
document.addEventListener('portal-reference-approved',event=>{const d=event.detail;if(d.method==='agregarAdministradorPortal'||d.method==='quitarAdministradorPortal')state.adminVersion=d.version;const item=(/ServicioPortal$/.test(d.method)?state.services:state.meetings).find(x=>x.id===d.id);if(item)item.version=d.version;});
document.addEventListener('click',click);syncMobileMenu();document.addEventListener('change',change);document.addEventListener('input',e=>{if(e.target?.id==='rosterUrl')rosterUrlTouched=true;});document.addEventListener('submit',e=>{if(!e.target.matches('form'))return;e.preventDefault();submit(e.target,e);});render();
if(window.google?.script?.run){loadAdminServices();cargarResumenInicio();google.script.run.withSuccessHandler(info=>{state.roster.activeStatus=info;state.roster.statusLoading=false;state.roster.statusError='';render();}).withFailureHandler(err=>{state.roster.statusLoading=false;state.roster.statusError=String(err?.message||'No se pudo consultar la nómina.');render();}).obtenerEstadoNominaActiva();google.script.run.withSuccessHandler(pref=>{if(!rosterUrlTouched&&!state.roster.url&&pref?.url){state.roster.url=pref.url;if(window.PORTAL_DOMINIO.periodos.includes(pref.semestre))state.roster.period=pref.semestre;}}).withFailureHandler(()=>{}).obtenerPreferenciasNominaFuncionario();}else{state.servicesLoading=false;state.servicesError='No está disponible la conexión con el portal.';state.meetingLoading=false;state.meetingError='No está disponible la conexión con el portal.';state.roster.statusLoading=false;state.actividadLoading=false;render();}
})();
