
(function(){
  'use strict';
  if(window.PortalUI)return;
  const drafts=new Map();
  const messages={CREACION_YA_REGISTRADA:'Esta creación ya tiene un registro reservado o guardado. Comprueba la lista antes de iniciar otra; no se creó un duplicado.',PETICION_CONFLICTIVA:'La solicitud pendiente no coincide con esta edición. Comprueba el registro antes de repetirla.',SESION_INVALIDA:'Tu sesión venció. Reanúdala para continuar; lo escrito permanece en esta pantalla.',CONFLICTO_EDICION:'Otra persona modificó este registro. Tu edición se conserva. Revisa la versión vigente antes de guardar.',RESULTADO_PENDIENTE_REVISAR:'Todavía no se confirmó el guardado. Conservamos la solicitud para comprobar su resultado al reintentar. No crees un registro nuevo.',PETICION_VENCIDA:'Esta solicitud es antigua. Comprueba el registro guardado antes de volver a enviarla.',API_DESACTIVADA:'El portal está temporalmente en mantenimiento. Inténtalo más tarde.',NO_AUTORIZADO:'Tu cuenta no tiene permiso para realizar esta operación.',TIEMPO_AGOTADO:'La conexión tardó demasiado. Lo escrito se conserva. Si estabas guardando, comprueba el resultado al reintentar.',SIN_CONEXION:'No pudimos comunicarnos con el portal. Comprueba tu conexión y vuelve a intentarlo.'};
  function text(error){const code=error&&error.code||error&&error.message||String(error||'');return messages[code]||(/^CD_|^CA_|^GDU_/.test(code)?'No se pudo completar la operación. Vuelve a consultar el estado; no se ampliaron los destinatarios ni los permisos.':code||'No se pudo completar la operación.');}
  function key(form){return form.dataset.portalDraftKey||'';}
  function mark(event){const form=event.target.closest&&event.target.closest('form');if(form)form.dataset.portalDirty='true';}
  document.addEventListener('input',mark);document.addEventListener('change',mark);
  function capture(){
    const active=document.activeElement;
    document.querySelectorAll('form[data-portal-dirty="true"]').forEach(form=>{
      if(!key(form))return;
      const fields=Array.from(form.querySelectorAll('input,select,textarea')).filter(el=>el.type!=='password'&&el.type!=='file').map(el=>({id:el.id,name:el.name,type:el.type,value:el.value,checked:el.checked}));
      drafts.set(key(form),{fields,version:form.dataset.recordVersion||'',creation:form.dataset.portalCreationToken||'',focus:active&&form.contains(active)?active.id:'',start:active&&form.contains(active)?active.selectionStart:null,end:active&&form.contains(active)?active.selectionEnd:null});
    });
  }
  function restore(scope){
    document.querySelectorAll('#screen form').forEach(form=>{
      form.dataset.portalDraftKey=scope+'|'+(form.id||form.dataset.serviceForm||'form');
      if(['addServiceForm','meetingForm'].includes(form.id)&&!form.dataset.recordVersion)form.dataset.portalCreationToken=crypto.randomUUID();
      const saved=drafts.get(key(form));if(!saved)return;
      form.dataset.portalDirty='true';form.dataset.recordVersion=saved.version;form.dataset.portalCreationToken=saved.creation;
      saved.fields.forEach(field=>{const el=Array.from(form.elements).find(el=>field.id?el.id===field.id:el.name===field.name);if(el){el.value=field.value;if(field.type==='checkbox'||field.type==='radio')el.checked=field.checked;}});
      if(saved.focus){const el=document.getElementById(saved.focus);if(el&&form.contains(el)){el.focus({preventScroll:true});try{if(saved.start!==null)el.setSelectionRange(saved.start,saved.end);}catch(_){}}}
    });
  }
  function clear(form){if(typeof form==='string')form=document.getElementById(form);if(!form)return;drafts.delete(key(form));delete form.dataset.portalDirty;}
  function notice(error){
    let node=document.getElementById('portal-operation-notice');
    if(!node){node=document.createElement('div');node.id='portal-operation-notice';node.className='portal-operation-notice';node.setAttribute('role','alert');const parent=document.querySelector('#screen')?.parentElement||document.querySelector('#portal-view')||document.body;parent.prepend(node);}
    node.replaceChildren();node.hidden=false;const message=document.createElement('p');message.textContent=text(error);node.appendChild(message);
    if((error.code||error.message)==='SESION_INVALIDA'&&window.PortalPages){const login=document.createElement('button');login.type='button';login.className='btn alt';login.textContent='Reanudar sesión institucional';login.onclick=()=>{login.disabled=true;PortalPages.reauthenticate().then(()=>{node.hidden=true;document.dispatchEvent(new Event('portal-session-restored'));}).catch(err=>{login.disabled=false;message.textContent=text(err);});};node.appendChild(login);}
    if((error.code||error.message)==='CONFLICTO_EDICION'&&error.context&&window.PortalPages){
      const {method,args}=error.context,service=/ServicioPortal$/.test(method),admins=/AdministradorPortal$/.test(method),id=String(args[0]?.id||args[0]||'');
      const review=document.createElement('button');review.type='button';review.className='btn alt';review.textContent='Revisar versión vigente';node.appendChild(review);
      review.onclick=async()=>{
        review.disabled=true;
        try{
          const current=await PortalPages.rpc(service?'listarServiciosAdmin':admins?'listarAdministradoresPortal':'listarReunionesFuncionario',[]);
          const item=admins?current:(service?current.servicios:current.reuniones).find(x=>x.id===id);
          if(!item)throw Error('El registro ya no está disponible. Tu edición permanece en el formulario.');
          const list=document.createElement('dl'),fields=admins?[['correos','Funcionarios autorizados']]:service?[['name','Nombre'],['description','Descripción'],['url','Enlace'],['active','Visible']]:[['title','Título'],['date','Fecha'],['time','Hora'],['place','Lugar'],['deadline','Plazo de confirmación'],['agenda','Temario'],['acuerdos','Acuerdos']];
          fields.forEach(([key,label])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=Array.isArray(item[key])?item[key].join(', '):typeof item[key]==='boolean'?(item[key]?'Sí':'No'):String(item[key]||'Sin indicar');list.append(dt,dd);});node.appendChild(list);
          const accept=document.createElement('button');accept.type='button';accept.className='btn alt';accept.textContent='Conservar mi edición sobre esta versión';node.appendChild(accept);
          accept.onclick=()=>{
            if(!window.confirm('Se conservarán todos los campos de tu borrador. Al guardar reemplazarán los valores vigentes que acabas de revisar. ¿Continuar?'))return;
            const form=service?Array.from(document.querySelectorAll('form[data-service-form]')).find(f=>f.dataset.serviceForm===id):document.getElementById(admins?'adminForm':method==='guardarAsistenciaReunionFuncionario'?'meetingAttendanceForm':method==='guardarAcuerdosReunionFuncionario'?'meetingMinutesForm':'meetingForm');
            if(form){form.dataset.recordVersion=item.version;const saved=drafts.get(key(form));if(saved)saved.version=item.version;}
            document.dispatchEvent(new CustomEvent('portal-reference-approved',{detail:{method,id,version:item.version}}));node.hidden=true;
          };
        }catch(err){message.textContent=text(err);review.disabled=false;}
      };
    }
    const close=document.createElement('button');close.type='button';close.className='btn ghost';close.textContent='Cerrar aviso';close.onclick=()=>{node.hidden=true;};node.appendChild(close);
  }
  document.addEventListener('portal-operation-error',event=>notice(event.detail));
  // Conservar el foco dentro de los diálogos existentes, sin alterar su diseño.
  let returnFocus=null,opened=null;
  document.addEventListener('focusin',event=>{if(!event.target.closest('[role="dialog"]'))returnFocus=event.target;});
  document.addEventListener('keydown',event=>{
    const dialog=Array.from(document.querySelectorAll('[role="dialog"]')).find(el=>!el.hidden&&el.getClientRects().length);
    if(!dialog){if(opened&&returnFocus&&returnFocus.isConnected)returnFocus.focus({preventScroll:true});opened=null;return;}
    opened=dialog;
    if(event.key!=='Tab')return;
    const list=Array.from(dialog.querySelectorAll('button,a[href],input,select,textarea,[tabindex]')).filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
    if(!list.length){event.preventDefault();return;}
    const first=list[0],last=list[list.length-1];
    if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus();}
  });
  window.PortalUI=Object.freeze({capture,restore,clear,text,notice});
})();
