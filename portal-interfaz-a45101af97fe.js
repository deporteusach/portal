
(function () {
  'use strict';
  // Controla la interfaz y muestra solo el perfil que el servidor autorizó.
  // Nunca realiza por sí mismo la autorización de la persona.
  var root = document.getElementById('portal-view');
  if (!root) return;

  var tabs = ['inicio','servicios','capitania','perfil'];
  var captainAccess = false;
  var modalLayer = document.getElementById('home-modal');
  var modalTitle = document.getElementById('home-modal-title');
  var modalCopy = document.getElementById('home-modal-body');
  var modalEyebrow = document.getElementById('home-modal-eyebrow');
  var modalNote = document.getElementById('home-modal-note');
  var lastFocused = null;
  var portalProfileApplied = false;

  function initialsFromName(name) {
    return String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); }).join('');
  }

  function formatSemester(value) {
    var match = /^(20\d{2})-([12])$/.exec(String(value || ''));
    if (!match) return String(value || '');
    return match[1] + ' · ' + (match[2] === '1' ? 'Primer semestre' : 'Segundo semestre');
  }


  function normalizeSelectionArtKey(value) {
    return String(value || '').toLocaleLowerCase('es')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ').trim();
  }

  // Resuelve la disciplina base: Hombres y Mujeres comparten una sola imagen.
  // Se ordena por longitud para que 'tenis de mesa' no coincida con 'tenis'.
  function selectionSportArtKey(selection, dictionary) {
    var key = normalizeSelectionArtKey(selection);
    var sports = Object.keys(dictionary || {}).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < sports.length; i++) {
      var sport = sports[i];
      if (key === sport || key.indexOf(sport + ' ') === 0) return sport;
    }
    return '';
  }

  // Images are selected only for names supplied by the verified profile.
  function setSelectionArtwork(selection) {
    var art = document.getElementById('home-selection-image');
    var card = document.querySelector('.home-selection');
    if (!art || !card) return;
    // El diseño aprobado funciona con nombres reales (Hombres, Mujeres, etc.):
    // la tipografía es HTML, nunca está impresa dentro de una foto.
    card.classList.remove('has-approved-futsal-banner');
    var oldBanner = card.querySelector('.home-selection__banner-final');
    if (oldBanner) oldBanner.remove();
    var dictionary = window.USACH_SELECTION_ART || {};
    var key = selectionSportArtKey(selection, dictionary);
    var nombreArte = key ? dictionary[key] : '';
    var url = nombreArte ? (window.USACH_SELECTION_ART_DATA || {})[nombreArte] || '' : '';
    card.classList.toggle('has-usachin-banner', !!url);
    if (!url) {
      art.hidden = true;
      art.removeAttribute('src');
      return;
    }
    art.hidden = false;
    if (art.src !== url) art.src = url;
  }

  window.applyPortalProfile = function (profile) {
    if (!profile || !Array.isArray(profile.selecciones) || !profile.selecciones.length) return;
    certificadoPerfil = { selecciones: profile.selecciones.slice() };
    portalProfileApplied = true;
    var name = String(profile.nombre || '').trim();
    var shortName = String(profile.nombreCorto || 'deportista').trim();
    var email = String(profile.correo || '').trim();
    var selections = profile.selecciones.map(function (value) { return String(value || '').trim(); }).filter(Boolean);
    var initials = initialsFromName(name) || 'US';
    var primary = selections[0] || 'Selección deportiva';
    var semester = formatSemester(profile.semestre);

    var greeting = document.getElementById('home-greeting-name');
    var selectionName = document.getElementById('home-selection-name');
    var selectionSeason = document.getElementById('home-selection-season');
    var selectionMore = document.getElementById('home-selection-more');
    var avatar = document.getElementById('home-avatar-initials');
    var profileAvatar = document.getElementById('home-profile-avatar');
    var profileName = document.getElementById('home-profile-name');
    var profileCaption = document.getElementById('home-profile-caption');
    var profileSelections = document.getElementById('home-profile-selections');
    var profileStatus = document.getElementById('home-profile-status');
    var profileSemester = document.getElementById('home-profile-semester');
    var profileEmail = document.getElementById('home-profile-email');
    var demoPill = document.getElementById('home-demo-pill');

    if (greeting) greeting.textContent = shortName;
    if (selectionName) {
      selectionName.textContent = primary;
      selectionName.classList.toggle('is-long', primary.length > 20);
    }
    var selectionCard = document.querySelector('.home-selection');
    if (selectionCard) selectionCard.classList.toggle('has-long-name', primary.length > 16);
    setSelectionArtwork(primary);

    if (selectionMore) {
      selectionMore.hidden = selections.length < 2;
      selectionMore.textContent = selections.length > 1 ? 'También integras: ' + selections.slice(1).join(' · ') : '';
    }
    if (avatar) avatar.textContent = initials;
    if (profileAvatar) profileAvatar.textContent = initials;
    if (profileName) {
      // La columna con nombre completo se registra como APELLIDOS NOMBRES en la nómina.
      // Usamos el primer nombre verificado para encontrar el límite sin inferir un corte fijo.
      var componentes = name.split(/\s+/).filter(Boolean);
      var normalizarParte = function (parte) { return String(parte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es'); };
      var inicioNombres = componentes.findIndex(function (parte, indice) {
        return indice > 0 && normalizarParte(parte) === normalizarParte(shortName);
      });
      profileName.replaceChildren();
      profileName.setAttribute('aria-label', name);
      if (inicioNombres > 0 && inicioNombres < componentes.length) {
        var nombres = document.createElement('span');
        nombres.className = 'home-profile-name__given';
        nombres.textContent = componentes.slice(inicioNombres).join(' ');
        var apellidos = document.createElement('span');
        apellidos.className = 'home-profile-name__family';
        apellidos.textContent = componentes.slice(0, inicioNombres).join(' ');
        profileName.append(nombres, apellidos);
      } else {
        profileName.textContent = name;
      }
    }

    if (profileSelections) profileSelections.textContent = selections.join(' · ');
    if (profileStatus) {
      profileStatus.textContent = '';
      var statusIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      var statusUse = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      statusUse.setAttribute('href', '#hico-check');
      statusIcon.appendChild(statusUse);
      profileStatus.appendChild(statusIcon);
      profileStatus.appendChild(document.createTextNode(' Activo'));
    }
    if (profileSemester) profileSemester.textContent = semester;
    if (profileEmail) profileEmail.textContent = email;
    if (demoPill) demoPill.hidden = true;

    loadCaptainArea();
    loadPortalServices();
  };

  function showHomeToast(message) {
    var node = document.getElementById('home-toast');
    if (!node) return;
    node.textContent = String(message || '');
    node.hidden = false;
    window.clearTimeout(showHomeToast.timer);
    showHomeToast.timer = window.setTimeout(function () { node.hidden = true; }, 4200);
  }

  // Mi capitanía: Resumen solo de novedades relevantes; el historial vive en sus pestañas.
  var captainSubTab = 'resumen';
  var captainState={reuniones:[],reunionesCargadas:false,errorReuniones:''};
  var captainRoleLoading=false;
  function captainElement(tag,text,className){
    var e=document.createElement(tag);
    if(className)e.className=className;
    if(text!=null)e.textContent=String(text);
    return e;
  }
  function captainDateTimeChile(){
    try{
      var items=new Intl.DateTimeFormat('en-US',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
      var p={};items.forEach(function(x){p[x.type]=x.value;});
      return p.year+'-'+p.month+'-'+p.day+' '+p.hour+':'+p.minute;
    }catch(e){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
  }
  function captainFriendlyDate(date){
    var match=/^(20\d{2})-(\d{2})-(\d{2})$/.exec(String(date||''));
    if(!match)return String(date||'');
    var months=['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'];
    var month=months[Number(match[2])-1];
    return month?Number(match[3])+' '+month+(Number(match[1])!==Number(captainDateTimeChile().slice(0,4))?' '+match[1]:''):String(date||'');
  }
  function captainMeetingWhen(item){return String(item.date||'')+' '+String(item.time||'00:00');}
  function captainFutureMeeting(item,now){return item.status==='Programada' && captainMeetingWhen(item)>now;}
  function captainIsAnswered(item){return !!(item.respuesta && ['Asistiré','No asistiré','Reemplazante'].indexOf(item.respuesta.kind)!==-1);}
  function captainIsActionable(item,now){return captainFutureMeeting(item,now) && !captainIsAnswered(item) && (!item.deadline || item.deadline>=now.slice(0,10));}
  function captainSetSubTab(name){
    if(['resumen','reuniones'].indexOf(name)===-1)return;
    captainSubTab=name;
    root.querySelectorAll('[data-captain-tab]').forEach(function(button){
      var active=button.dataset.captainTab===name;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-selected',String(active));
      button.tabIndex=active?0:-1;
    });
    ['resumen','reuniones'].forEach(function(x){
      var pane=document.getElementById('home-captain-pane-'+x);
      if(pane)pane.hidden=x!==name;
    });
    if(name==='resumen')captainRenderSummary();
    if(!captainState.reunionesCargadas||captainState.errorReuniones)loadCaptainMeetings();
  }


  function captainSummaryRow(label,detail,action,key){
    var row=captainElement('button',null,'home-captain-summary-row home-captain-summary-action');
    row.type='button';row.dataset[action]=key;
    var txt=captainElement('span',null,'home-captain-summary-row__text');
    txt.appendChild(captainElement('strong',label));
    txt.appendChild(captainElement('small',detail));
    row.appendChild(txt);row.appendChild(captainElement('span','›','home-captain-summary-chevron'));
    return row;
  }
  function captainSummaryGroup(target,title,rows,tabName,total){
    if(!rows.length)return;
    var section=captainElement('section',null,'home-captain-summary-group');
    section.appendChild(captainElement('h2',title,'home-captain-summary-heading'));
    rows.forEach(function(row){section.appendChild(row);});
    if(total>rows.length){
      var more=captainElement('button','Ver todas ('+total+')','home-captain-more');
      more.type='button';more.dataset.captainGo=tabName;
      section.appendChild(more);
    }
    target.appendChild(section);
  }
  function captainRenderSummary(){
    var target=document.getElementById('home-captain-summary');
    if(!target)return;
    target.replaceChildren();
    if(captainMeetingsLoading||!captainState.reunionesCargadas){
      target.appendChild(captainElement('p','Cargando novedades…','home-empty'));return;
    }
    if(captainState.errorReuniones){
      target.appendChild(captainElement('p',captainState.errorReuniones,'home-empty'));return;
    }
    var now=captainDateTimeChile(),current=captainState.reuniones.filter(function(m){return captainFutureMeeting(m,now);}).sort(function(a,b){return captainMeetingWhen(a).localeCompare(captainMeetingWhen(b));}),pending=current.filter(function(m){return captainIsActionable(m,now);});
    captainSummaryGroup(target,'Por confirmar',pending.slice(0,2).map(function(m){return captainSummaryRow(m.title||'Reunión',captainFriendlyDate(m.date)+' · '+m.time,'captainSummaryMeeting',m.id+'|'+m.seleccion);}),'reuniones',pending.length);
    var next=current.find(function(m){return m.respuesta&&m.respuesta.kind==='Asistiré';});
    if(next)captainSummaryGroup(target,'Próxima reunión',[captainSummaryRow(next.title,captainFriendlyDate(next.date)+' · '+next.time+(next.place?' · '+next.place:''),'captainSummaryMeeting',next.id+'|'+next.seleccion)],'reuniones',1);
    if(!target.children.length)target.appendChild(captainElement('p','No tienes reuniones pendientes.','home-empty'));
  }


  function loadCaptainArea(){if(!portalProfileApplied||captainRoleLoading||!window.google?.script?.run)return;captainRoleLoading=true;google.script.run.withSuccessHandler(function(info){captainRoleLoading=false;captainAccess=info?.esCapitan===true;['home-captain-nav','home-captain-nav-mobile','home-captain-entry'].forEach(function(id){var n=document.getElementById(id);if(n)n.hidden=!captainAccess;});var names=document.getElementById('home-captain-selections');if(names)names.textContent=(info?.selecciones||[]).join(' · ');if(!captainAccess){var page=document.getElementById('home-panel-capitania');if(page&&!page.hidden)selectTab('inicio');}}).withFailureHandler(function(){captainRoleLoading=false;PortalUI.notice(new Error('No pudimos comprobar tu capitanía por un problema de conexión. Puedes volver a consultarla sin perder tu acceso al portal.'));var notice=document.getElementById('portal-operation-notice'),retry=document.createElement('button');retry.type='button';retry.className='btn alt';retry.textContent='Volver a consultar capitanía';retry.onclick=function(){notice.hidden=true;loadCaptainArea();};notice.appendChild(retry);}).obtenerEspacioCapitanDeportista();}
  root.addEventListener('click',function(event){
    var target=event.target;
    var tab=target.closest('[data-captain-tab]');
    if(tab){captainSetSubTab(tab.dataset.captainTab);return;}
    var go=target.closest('[data-captain-go]');
    if(go){captainSetSubTab(go.dataset.captainGo);return;}


    var summaryMeeting=target.closest('[data-captain-summary-meeting]');
    if(summaryMeeting){
      captainSetSubTab('reuniones');
      var key=summaryMeeting.dataset.captainSummaryMeeting;
      var selected=Array.from(root.querySelectorAll('.home-captain-meeting')).filter(function(x){return x.dataset.captainItemKey===key;})[0];
      if(selected){
        var details=selected.closest('details');if(details)details.open=true;
        selected.scrollIntoView({block:'nearest',behavior:'smooth'});
      }
      return;
    }


  });
  root.addEventListener('keydown',function(event){
    var tab=event.target.closest('[data-captain-tab]');
    if(!tab||['ArrowLeft','ArrowRight','Home','End'].indexOf(event.key)===-1)return;
    var buttons=Array.from(root.querySelectorAll('[data-captain-tab]'));
    var i=buttons.indexOf(tab);
    if(i<0)return;
    event.preventDefault();
    var next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(i+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
    captainSetSubTab(buttons[next].dataset.captainTab);buttons[next].focus();
  });

  // Convocatorias internas del módulo Reuniones. El servidor verifica el cargo
  // en CADA lectura y confirmación; estos controles visuales no son autorización.
  var captainMeetingsLoading = false;
  var captainReplacementCache = Object.create(null);
  function captainReplacementKey(id,team){return String(id||'')+'|'+String(team||'');}
  function setCaptainReplacementOptions(form,items){
    if(!form||!form.isConnected)return;
    var selector=form.querySelector('select[name="replacement"]');
    if(!selector)return;
    var previo=String(selector.dataset.pendingSelection||selector.value||'');
    selector.replaceChildren();
    var placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=items.length?'Selecciona integrante de la selección':'No hay integrantes disponibles';
    selector.appendChild(placeholder);
    items.forEach(function(persona){
      var option=document.createElement('option');option.value=persona.correo;
      option.textContent=persona.nombre;
      selector.appendChild(option);
    });
    if(items.some(function(p){return p.correo===previo;}))selector.value=previo;
    else selector.value='';
    delete selector.dataset.pendingSelection;
    selector.disabled=!items.length;
    var message=form.querySelector('[data-captain-replacement-msg]');
    if(message)message.textContent=items.length?'Solo integrantes vigentes de tu selección.':'';
  }
  function loadCaptainReplacementOptions(form){
    if(!form||!form.isConnected||!captainAccess)return;
    var id=form.dataset.captainMeetingId,team=form.dataset.captainMeetingTeam;
    var key=captainReplacementKey(id,team),record=captainReplacementCache[key];
    if(record&&record.items){setCaptainReplacementOptions(form,record.items);return;}
    var selector=form.querySelector('select[name="replacement"]');
    var message=form.querySelector('[data-captain-replacement-msg]');
    if(selector)selector.disabled=true;
    if(message)message.textContent='Consultando nómina…';
    if(record&&record.loading){record.subscribers.push(form);return;}
    record={loading:true,subscribers:[form]};
    captainReplacementCache[key]=record;
    if(!window.google||!google.script||!google.script.run||typeof google.script.run.listarReemplazantesReunionCapitan!=='function'){
      record.loading=false;delete captainReplacementCache[key];
      if(message)message.textContent='Actualiza la implementación para seleccionar reemplazantes.';
      return;
    }
    google.script.run.withSuccessHandler(function(items){
      record.loading=false;record.items=Array.isArray(items)?items:[];
      record.subscribers.forEach(function(form){setCaptainReplacementOptions(form,record.items);});
      record.subscribers=[];
    }).withFailureHandler(function(error){
      record.loading=false;delete captainReplacementCache[key];
      record.subscribers.forEach(function(form){
        if(!form||!form.isConnected)return;
        var el=form.querySelector('[data-captain-replacement-msg]');
        if(el)el.textContent=String(error&&error.message||'No se pudo consultar la nómina. Vuelve a seleccionar reemplazante.');
      });
    }).listarReemplazantesReunionCapitan(id,team);
  }

  function captainMeetingText(tag,content,className) {
    var e=document.createElement(tag);
    if(className)e.className=className;
    e.textContent=String(content==null?'':content);
    return e;
  }
  function captainMeetingCard(item, allowForm){
    var card=captainMeetingText('article',null,'home-captain-item home-captain-meeting');
    card.dataset.captainItemKey=String(item.id||'')+'|'+String(item.seleccion||'');
    card.appendChild(captainMeetingText('strong',item.title||'Reunión'));
    card.appendChild(captainMeetingText('div',captainFriendlyDate(item.date)+' · '+(item.time||'')+' · '+(item.place||''),'home-captain-meeting__data'));
    card.appendChild(captainMeetingText('small',item.seleccion+(item.deadline?' · Confirmar hasta '+item.deadline:'')));
    if(item.agenda)card.appendChild(captainMeetingText('p',item.agenda));
    if(item.acuerdos)card.appendChild(captainMeetingText('p','Acuerdos: '+item.acuerdos,'home-captain-meeting__note'));
    var status=item.status||'Programada';
    var current=item.respuesta&&item.respuesta.kind;
    var now=captainDateTimeChile();
    var expired=!!(item.deadline&&item.deadline<now.slice(0,10));
    var statusText=status==='Cancelada'?'Reunión cancelada':status==='Finalizada'?'Reunión finalizada':current?'Tu respuesta: '+current:expired?'Plazo de confirmación cerrado':'Pendiente de confirmación';
    var span=captainMeetingText('div',statusText,'home-captain-meeting__state');
    if(status==='Cancelada')span.classList.add('is-cancelled');
    card.appendChild(span);
    if(current==='Reemplazante'&&item.respuesta.name)card.appendChild(captainMeetingText('div','Reemplazante: '+item.respuesta.name,'home-captain-meeting__note'));
    if(allowForm&&status==='Programada'&&!expired&&captainMeetingWhen(item)>now){
      var form=document.createElement('form');form.className='home-captain-meeting__form';
      form.dataset.captainMeetingId=String(item.id||'');form.dataset.captainMeetingTeam=String(item.seleccion||'');
      var label=captainMeetingText('label','Confirmación');
      var select=document.createElement('select');select.name='answer';select.required=true;
      [['','Selecciona una opción'],['Asistiré','Asistiré'],['No asistiré','No asistiré'],['Reemplazante','Enviaré reemplazante']].forEach(function(entry){
        var option=document.createElement('option');option.value=entry[0];option.textContent=entry[1];
        if(entry[0]===current)option.selected=true;select.appendChild(option);
      });
      label.appendChild(select);form.appendChild(label);
      var replacementLabel=captainMeetingText('label','Integrante de mi selección');
      replacementLabel.hidden=current!=='Reemplazante';replacementLabel.dataset.captainReplacementLabel='';
      var replacementSelect=document.createElement('select');replacementSelect.name='replacement';
      replacementSelect.disabled=true;replacementSelect.required=current==='Reemplazante';
      replacementSelect.dataset.pendingSelection=current==='Reemplazante'?String(item.respuesta.email||''):'';
      var first=document.createElement('option');first.value='';first.textContent='Selecciona «Enviaré reemplazante»';
      replacementSelect.appendChild(first);replacementLabel.appendChild(replacementSelect);
      var message=captainMeetingText('small','','home-captain-meeting__note');
      message.dataset.captainReplacementMsg='';replacementLabel.appendChild(message);
      form.appendChild(replacementLabel);
      var button=captainMeetingText('button',current?'Actualizar respuesta':'Confirmar asistencia');button.type='submit';form.appendChild(button);
      card.appendChild(form);
    }
    return card;
  }
  function renderCaptainMeetings(items){
    var target=document.getElementById('home-captain-meetings');
    if(!target)return;
    target.replaceChildren();
    if(!Array.isArray(items)||!items.length){
      target.appendChild(captainMeetingText('p','No tienes reuniones convocadas.','home-empty'));return;
    }
    var now=captainDateTimeChile();
    var upcoming=items.filter(function(item){return captainFutureMeeting(item,now);});
    var history=items.filter(function(item){return !captainFutureMeeting(item,now);});
    upcoming.sort(function(a,b){return captainMeetingWhen(a).localeCompare(captainMeetingWhen(b));});
    history.sort(function(a,b){return captainMeetingWhen(b).localeCompare(captainMeetingWhen(a));});
    if(upcoming.length){
      target.appendChild(captainMeetingText('h2','Próximas','home-captain-meetings-heading'));
      upcoming.forEach(function(item){
        var card=captainMeetingCard(item,true);target.appendChild(card);
        if(item.respuesta&&item.respuesta.kind==='Reemplazante')loadCaptainReplacementOptions(card.querySelector('form'));
      });
    }
    if(history.length){
      target.appendChild(captainMeetingText('h2','Anteriores y canceladas','home-captain-meetings-heading'));
      var list=captainMeetingText('div',null,'home-captain-history-list');
      history.forEach(function(item){
        var details=captainMeetingText('details',null,'home-captain-history-item');
        var summary=document.createElement('summary'),heading=document.createElement('span');
        heading.appendChild(captainMeetingText('strong',item.title||'Reunión'));
        heading.appendChild(captainMeetingText('small',captainFriendlyDate(item.date)+' · '+(item.time||'')+' · '+(item.status||'Finalizada')));
        summary.appendChild(heading);details.appendChild(summary);
        details.appendChild(captainMeetingCard(item,false));list.appendChild(details);
      });
      target.appendChild(list);
    }
  }
  function loadCaptainMeetings(){
    if(!captainAccess||!window.google||!google.script||!google.script.run||captainMeetingsLoading)return;
    captainMeetingsLoading=true;
    captainState.errorReuniones='';
    captainRenderSummary();
    google.script.run.withSuccessHandler(function(info){
      captainMeetingsLoading=false;
      if(info?.esCapitan!==true){captainAccess=false;['home-captain-nav','home-captain-nav-mobile','home-captain-entry'].forEach(function(id){var n=document.getElementById(id);if(n)n.hidden=true;});selectTab('inicio');return;}
      captainState.reuniones=info&&info.esCapitan&&Array.isArray(info.reuniones)?info.reuniones:[];
      captainState.reunionesCargadas=true;captainState.errorReuniones='';
      renderCaptainMeetings(captainState.reuniones);captainRenderSummary();
    }).withFailureHandler(function(err){
      captainMeetingsLoading=false;
      captainState.reunionesCargadas=true;
      captainState.errorReuniones=String(err&&err.message||'No se pudieron cargar las reuniones.');
      var target=document.getElementById('home-captain-meetings');
      if(target){target.replaceChildren();target.appendChild(captainMeetingText('p',captainState.errorReuniones,'home-empty'));}
      captainRenderSummary();
    }).listarReunionesCapitan();
  }
  root.addEventListener('change',function(event){
    var select=event.target;
    if(!select||!select.matches||!select.matches('[data-captain-meeting-id] select[name="answer"]'))return;
    var form=select.closest('form'),lab=form&&form.querySelector('[data-captain-replacement-label]'),selector=lab&&lab.querySelector('select[name="replacement"]');
    if(lab){lab.hidden=select.value!=='Reemplazante';selector.required=select.value==='Reemplazante';
      if(select.value==='Reemplazante')loadCaptainReplacementOptions(form);}
  });
  root.addEventListener('submit',function(event){
    var form=event.target;
    if(!form||!form.hasAttribute('data-captain-meeting-id'))return;
    event.preventDefault();
    if(!captainAccess||!window.google||!google.script||!google.script.run)return;
    var value=String(form.querySelector('select[name="answer"]').value||'');
    var email=String(form.querySelector('select[name="replacement"]').value||'').trim();
    if(!value){showHomeToast('Selecciona una confirmación.');return;}
    if(value==='Reemplazante'&&!email){showHomeToast('Selecciona un integrante vigente de tu nómina.');return;}
    var button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent='Guardando…';
    google.script.run.withSuccessHandler(function(info){
      captainState.reuniones=info&&Array.isArray(info.reuniones)?info.reuniones:[];
      captainState.reunionesCargadas=true;
      renderCaptainMeetings(captainState.reuniones);
      captainRenderSummary();
      showHomeToast('Confirmación guardada.');
    }).withFailureHandler(function(err){
      button.disabled=false;button.textContent='Reintentar';
      showHomeToast(String(err&&err.message||'No se pudo guardar la confirmación.'));
    }).responderReunionCapitan(form.dataset.captainMeetingId,form.dataset.captainMeetingTeam,value,email);
  });

  var portalServices = [];
  var portalServicesLoading=false, portalServicesLoadedAt=0;
  var portalServicesById = Object.create(null);
  var demoPortalServices = [
    { id: 'kine', name: 'Kinesiología', description: 'Consulta los requisitos y las vías de contacto para acceder a la atención de kinesiología.', url: '', icon: 'heart' },
    { id: 'cert_pertenencia', name: 'Certificado de pertenencia', description: 'Descarga tu certificado oficial sin solicitud.', url: '', icon: 'file' },
    { id: 'cert', name: 'Otros certificados', description: 'Solicita cartas y justificaciones deportivas.', url: '', icon: 'file' }
  ];

  function safePortalServiceUrl(value) {
    try {
      var parsed = new URL(String(value || '').trim());
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch (err) {
      return '';
    }
  }

  function makePortalServiceButton(item, compact) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = compact ? 'home-quick-card' : 'home-service-row';
    button.dataset.homeService = String(item.id);
    button.setAttribute('aria-label', String(item.name || 'Servicio'));

    var icon = document.createElement('span');
    icon.className = 'home-quick-card__icon ' + (item.icon === 'file' ? 'home-quick-card__icon--orange' : 'home-quick-card__icon--teal');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    // Ilustración propia de SEA: calendario y servicios universitarios.
    var isSea = String(item.id) === 'srv_1fcbc7a9a9804735b30af882681d0e70';
    try {
      var serviceUrl = new URL(String(item.url || ''));
      isSea = isSea || String(item.name || '').trim().toUpperCase() === 'SEA'
        && serviceUrl.protocol === 'https:' && serviceUrl.hostname === 'sea.usach.cl';
    } catch (ignore) {}
    if (isSea) {
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      var calendar = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      [['x', '3'], ['y', '4'], ['width', '18'], ['height', '17'], ['rx', '2']].forEach(function (attr) {
        calendar.setAttribute(attr[0], attr[1]);
      });
      var campus = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      campus.setAttribute('d', 'M7 2v4M17 2v4M3 9h18M6 14l6-3 6 3H6ZM8 14v4M12 14v4M16 14v4M6 19h12');
      svg.appendChild(calendar);
      svg.appendChild(campus);
    } else {
      var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', item.icon === 'heart' ? '#hico-heart' : item.icon === 'file' ? '#hico-document' : '#hico-info');
      svg.appendChild(use);
    }
    icon.appendChild(svg);
    button.appendChild(icon);

    if (compact) {
      var title = document.createElement('span');
      title.className = 'home-quick-card__title';
      title.textContent = String(item.name || 'Servicio');
      var description = document.createElement('span');
      description.className = 'home-quick-card__desc';
      description.textContent = String(item.description || (item.url ? 'Ver información y acceder' : 'Consultar información'));
      var arrow = document.createElement('span');
      arrow.className = 'home-quick-card__arrow';
      var arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      var arrowUse = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      arrowUse.setAttribute('href', '#hico-arrow');
      arrowSvg.appendChild(arrowUse);
      arrow.appendChild(arrowSvg);
      button.appendChild(title);
      button.appendChild(description);
      button.appendChild(arrow);
    } else {
      var body = document.createElement('span');
      var strong = document.createElement('strong');
      strong.textContent = String(item.name || 'Servicio');
      var small = document.createElement('small');
      small.textContent = String(item.description || (item.url ? 'Ver información y acceder' : 'Consultar información'));
      body.appendChild(strong);
      body.appendChild(small);
      var rowArrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      rowArrow.setAttribute('class', 'home-service-row__arrow');
      var rowArrowUse = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      rowArrowUse.setAttribute('href', '#hico-arrow');
      rowArrow.appendChild(rowArrowUse);
      button.appendChild(body);
      button.appendChild(rowArrow);
    }
    return button;
  }

  function renderPortalServices(items) {
    portalServices = Array.isArray(items) ? items.filter(function (item) {
      return item && String(item.id || '').trim() && String(item.name || '').trim();
    }) : [];
    portalServicesById = Object.create(null);
    portalServices.forEach(function (item) { portalServicesById[String(item.id)] = item; });

    var quickTitle = document.getElementById('home-quick-title');
    var quickGrid = document.getElementById('home-quick-grid');
    var serviceStack = document.getElementById('home-service-stack');
    var empty = document.getElementById('home-service-empty');
    var guidance = document.getElementById('home-service-guidance');
    var hasServices = portalServices.length > 0;

    if (quickGrid) {
      quickGrid.replaceChildren();
      var quickIds = ['cert_pertenencia', 'cert', 'kine', 'srv_1fcbc7a9a9804735b30af882681d0e70'];
      portalServices.slice().sort(function (a, b) {
        var first = quickIds.indexOf(String(a.id)), second = quickIds.indexOf(String(b.id));
        return (first < 0 ? quickIds.length : first) - (second < 0 ? quickIds.length : second);
      }).slice(0, 4).forEach(function (item) { quickGrid.appendChild(makePortalServiceButton(item, true)); });
      quickGrid.hidden = !hasServices;
    }
    if (quickTitle) quickTitle.hidden = !hasServices;
    if (serviceStack) {
      serviceStack.replaceChildren();
      portalServices.forEach(function (item) { serviceStack.appendChild(makePortalServiceButton(item, false)); });
      serviceStack.hidden = !hasServices;
    }
    if (empty) {
      empty.hidden = hasServices;
      empty.textContent = 'Todavía no hay servicios publicados. Vuelve a revisar más adelante.';
    }
    if (guidance) guidance.hidden = !hasServices;
  }

  document.addEventListener('portal-session-restored',function(){loadCaptainArea();loadPortalServices();});
  function loadPortalServices() {
    if(portalServicesLoading||Date.now()-portalServicesLoadedAt<60000)return;
    portalServicesLoading=true;
    if (!window.google || !google.script || !google.script.run) {
      renderPortalServices([]);
      return;
    }
    google.script.run
      .withSuccessHandler(function (items) { portalServicesLoading=false;portalServicesLoadedAt=Date.now();renderPortalServices(items); })
      .withFailureHandler(function () {
        portalServicesLoading=false;renderPortalServices([]);
        var empty = document.getElementById('home-service-empty');
        if (empty) empty.textContent = 'No se pudieron cargar los servicios. Inténtalo nuevamente más tarde.';
      })
      .listarServiciosDeportista();
  }

  // Certificado de pertenencia: PDF institucional, sin solicitudes ni cambios en Mi perfil.
  var certificadoReturnFocus=null;
  var certificadoPerfil = null;
  var certificadoOcupado = false;
  var certificadoUrlActual = '';
  var certificadoPdfLibPromise = null;
  var certificadoFontkitPromise = null;
  var certificadoDialog = document.getElementById('home-certificado-modal');
  var certificadoBoton = document.getElementById('home-certificado-generar');
  var certificadoEstado = document.getElementById('home-certificado-estado');
  var certificadoEnlace = document.getElementById('home-certificado-enlace');

  function certificadoMensaje(texto, error) {
    if (!certificadoEstado) return;
    certificadoEstado.textContent = texto;
    certificadoEstado.classList.toggle('is-error', !!error);
  }
  function certificadoDescartarEnlace() {
    if (certificadoUrlActual) URL.revokeObjectURL(certificadoUrlActual);
    certificadoUrlActual = '';
    if (certificadoEnlace) { certificadoEnlace.hidden = true; certificadoEnlace.removeAttribute('href'); }
  }
  function certificadoCerrar() {
    if (!certificadoDialog || certificadoOcupado) return;
    certificadoDialog.hidden = true;
    if(certificadoReturnFocus&&certificadoReturnFocus.isConnected)certificadoReturnFocus.focus();
    document.body.classList.remove('home-modal-open');
    certificadoDescartarEnlace();
  }
  function certificadoAbrir() {
    if (!certificadoDialog) return;
    if (!certificadoPerfil || !Array.isArray(certificadoPerfil.selecciones) || !certificadoPerfil.selecciones.length) {
      showHomeToast('No se pudo comprobar tu selección activa. Recarga el portal.');
      return;
    }
    certificadoDescartarEnlace();
    certificadoMensaje('');
    certificadoBoton.disabled = false;
    certificadoBoton.firstChild.textContent = 'Descargar PDF ';
    certificadoReturnFocus=document.activeElement;
    certificadoDialog.hidden = false;
    document.body.classList.add('home-modal-open');
    certificadoBoton.focus();
  }
  function certificadoCargarScript(urls, listo) {
    if (listo()) return Promise.resolve();
    return new Promise(function(resolve, reject) {
      function siguiente(indice) {
        if (listo()) { resolve(); return; }
        if (indice >= urls.length) { reject(new Error('No fue posible cargar el motor PDF. Comprueba tu conexión.')); return; }
        var script = document.createElement('script');
        script.src = urls[indice];
        script.async = true;
        script.onload = function() { if (listo()) resolve(); else siguiente(indice+1); };
        script.onerror = function() { script.remove(); siguiente(indice+1); };
        document.head.appendChild(script);
      }
      siguiente(0);
    });
  }
  function certificadoLibrerias() {
    if (!certificadoPdfLibPromise) {
      certificadoPdfLibPromise = certificadoCargarScript([
        'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
        'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'
      ], function() { return !!(window.PDFLib && window.PDFLib.PDFDocument); }).catch(function(err) {
        certificadoPdfLibPromise = null; throw err;
      });
    }
    if (!certificadoFontkitPromise) {
      certificadoFontkitPromise = certificadoCargarScript([
        'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js',
        'https://unpkg.com/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js'
      ], function() { return !!window.fontkit; }).catch(function(err) {
        certificadoFontkitPromise = null; throw err;
      });
    }
    return Promise.all([certificadoPdfLibPromise, certificadoFontkitPromise]);
  }
  function certificadoBytes(base64) {
    var binary = atob(base64), result = new Uint8Array(binary.length);
    for (var i=0; i<binary.length; i++) result[i] = binary.charCodeAt(i);
    return result;
  }
  function certificadoFechaLarga(fecha) {
    var partes = String(fecha || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!partes) throw new Error('La fecha del certificado no es válida.');
    var meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    var mes = Number(partes[2]);
    if (mes < 1 || mes > 12) throw new Error('La fecha del certificado no es válida.');
    return 'Santiago, ' + Number(partes[1]) + ' de ' + meses[mes-1] + ' de ' + partes[3];
  }
  // Mantiene palabras enteras al ajustar líneas, pero permite mezclar Calibri
  // normal y negrita dentro de una misma palabra sin alterar la plantilla PDF.
  function certificadoAgruparLineas(texto, fonts, size, maxWidth, resaltados) {
    var marcas = Array.isArray(resaltados) ? resaltados.filter(function(r) {
      return r && Number.isInteger(r.inicio) && Number.isInteger(r.fin) &&
        r.inicio >= 0 && r.fin > r.inicio && r.fin <= texto.length;
    }) : [];
    function esNegrita(pos) {
      return marcas.some(function(r) { return pos >= r.inicio && pos < r.fin; });
    }
    var palabras=[], re=/\S+/g, m;
    while ((m=re.exec(texto)) !== null) {
      var partes=[], inicio=m.index, palabra=m[0];
      for (var k=0; k<palabra.length; k++) {
        var bold=esNegrita(inicio+k);
        var ultima=partes[partes.length-1];
        if (ultima && ultima.bold===bold) ultima.texto+=palabra[k];
        else partes.push({texto:palabra[k],bold:bold});
      }
      var ancho=partes.reduce(function(total,parte) {
        return total+(parte.bold?fonts.bold:fonts.regular).widthOfTextAtSize(parte.texto,size);
      },0);
      if (ancho > maxWidth) throw new Error('Un dato académico es demasiado largo para el certificado.');
      palabras.push({partes:partes,ancho:ancho});
    }
    var lineas=[], linea=[], anchoLinea=0;
    var espacio=fonts.regular.widthOfTextAtSize(' ',size);
    palabras.forEach(function(palabra) {
      if (linea.length && anchoLinea+espacio+palabra.ancho > maxWidth) {
        lineas.push(linea);linea=[palabra];anchoLinea=palabra.ancho;
      } else {
        if (linea.length) anchoLinea+=espacio;
        linea.push(palabra);anchoLinea+=palabra.ancho;
      }
    });
    if (linea.length) lineas.push(linea);
    return lineas;
  }
  async function certificadoGenerarDocumento(datos) {
    await certificadoLibrerias();
    var PDFLib = window.PDFLib;
    var pdf = await PDFLib.PDFDocument.load(certificadoBytes(datos.templateBase64));
    var page = pdf.getPages()[0];
    if (!page) throw new Error('La plantilla no contiene una página válida.');
    pdf.registerFontkit(window.fontkit);
    // Misma Calibri del proyecto oficial: no sustituirla silenciosamente.
    var recursos = page.node.Resources().lookup(PDFLib.PDFName.of('Font'), PDFLib.PDFDict);
    async function fuente(id,nombre) {
      var ref = recursos.lookup(PDFLib.PDFName.of(id), PDFLib.PDFDict);
      var descendientes = ref.lookupMaybe(PDFLib.PDFName.of('DescendantFonts'), PDFLib.PDFArray);
      if (descendientes) ref = descendientes.lookup(0,PDFLib.PDFDict);
      var descriptor = ref.lookup(PDFLib.PDFName.of('FontDescriptor'),PDFLib.PDFDict);
      var stream = descriptor.lookup(PDFLib.PDFName.of('FontFile2'),PDFLib.PDFRawStream);
      return pdf.embedFont(PDFLib.decodePDFRawStream(stream).decode(),{subset:true,customName:nombre});
    }
    var fonts = { regular: await fuente('USACHCalibriRegular','Calibri'), bold: await fuente('USACHCalibriBold','Calibri-Bold') };
    var negra = PDFLib.rgb(0,0,0);
    var fecha = certificadoFechaLarga(datos.fechaEmision);
    var titulo = String(datos.titulo || 'CERTIFICADO DEPORTISTA');
    page.drawText(fecha,{x:529.45-fonts.regular.widthOfTextAtSize(fecha,12),y:653.25,size:12,font:fonts.regular,color:negra});
    page.drawText(titulo,{x:306-fonts.bold.widthOfTextAtSize(titulo,14.04)/2,y:548.70,size:14.04,font:fonts.bold,color:negra});
    var texto = String(datos.textoFinal || '').trim();
    if (!texto) throw new Error('El certificado no contiene texto autorizado.');
    var bodySize=11.04, lineas;
    do {
      lineas = certificadoAgruparLineas(texto,fonts,bodySize,444.35,datos.resaltados);
      if (lineas.length * bodySize * 1.2174 <= 461.20 - 292 + 2) break;
      bodySize = Math.max(9.5, bodySize - 0.25);
      if (bodySize === 9.5) {
        lineas=certificadoAgruparLineas(texto,fonts,bodySize,444.35,datos.resaltados);
        if (lineas.length * bodySize * 1.2174 > 461.20 - 292 + 2) throw new Error('El texto excede el espacio del certificado.');
        break;
      }
    } while(true);
    var y=461.20;
    lineas.forEach(function(linea,index) {
      var total=linea.reduce(function(a,p){return a+p.ancho;},0);
      var espacio=fonts.regular.widthOfTextAtSize(' ',bodySize);
      var gap=(index<lineas.length-1 && linea.length>1) ? Math.max(espacio,(444.35-total)/(linea.length-1)) : espacio;
      var x=85.10;
      linea.forEach(function(palabra,j) {
        palabra.partes.forEach(function(parte) {
          var font=parte.bold?fonts.bold:fonts.regular;
          page.drawText(parte.texto,{x:x,y:y,size:bodySize,font:font,color:negra});
          x+=font.widthOfTextAtSize(parte.texto,bodySize);
        });
        if (j<linea.length-1) x+=gap;
      });
      y-=bodySize*1.2174;
    });
    return await pdf.save({useObjectStreams:false,addDefaultPage:false});
  }
  function certificadoDescargar() {
    if (certificadoOcupado) return;
    if (!window.google || !google.script || !google.script.run) {
      certificadoMensaje('Abre el portal publicado para descargar tu certificado.',true);return;
    }
    certificadoOcupado = true;
    certificadoBoton.disabled=true;
    certificadoMensaje('Preparando certificado institucional…');
    certificadoDescartarEnlace();
    google.script.run.withSuccessHandler(async function(datos) {
      try {
        if (!datos || !datos.templateBase64 || !datos.filename) throw new Error('El servidor no entregó la plantilla institucional.');
        certificadoMensaje('Generando PDF…');
        var bytes=await certificadoGenerarDocumento(datos);
        certificadoUrlActual=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
        certificadoEnlace.href=certificadoUrlActual;
        certificadoEnlace.download=String(datos.filename);
        certificadoEnlace.hidden=false;
        certificadoMensaje('Certificado generado. Si Safari no inicia la descarga, pulsa el enlace.');
        certificadoEnlace.click();
      } catch(err) {
        certificadoMensaje(err && err.message || 'No fue posible crear el certificado.',true);
      } finally { certificadoOcupado=false;certificadoBoton.disabled=false; }
    }).withFailureHandler(function(error) {
      certificadoOcupado=false; certificadoBoton.disabled=false;
      certificadoMensaje(String(error && error.message || 'No se pudo verificar tu nómina.'),true);
    }).prepararCertificadoPertenenciaPortal();
  }
  if (certificadoDialog && certificadoBoton) {
    certificadoBoton.addEventListener('click',certificadoDescargar);
    certificadoDialog.querySelectorAll('[data-cert-cerrar]').forEach(function(el) {el.addEventListener('click',certificadoCerrar);});
    certificadoDialog.addEventListener('keydown',function(ev) {if (ev.key === 'Escape') {ev.preventDefault();certificadoCerrar();}});
  }

  function openPortalService(item) {
    if (!item) return;
    if (String(item.id) === 'cert_pertenencia') { certificadoAbrir(); return; }
    var url = safePortalServiceUrl(item.url);
    if (url) {
      var opened = window.open(url, '_blank');
      if (opened) {
        try { opened.opener = null; } catch (err) {}
        return;
      }
      showModal({
        eyebrow: 'SERVICIO DEPORTIVO',
        title: String(item.name || 'Servicio'),
        copy: String(item.description || 'Consulta la información de este servicio.'),
        note: 'El navegador bloqueó la pestaña nueva. Permite las ventanas emergentes para abrir el enlace oficial.'
      });
      return;
    }
    showModal({
      eyebrow: 'SERVICIO DEPORTIVO',
      title: String(item.name || 'Servicio'),
      copy: String(item.description || 'Consulta con el Departamento de Deportes para conocer los detalles de este servicio.'),
      note: 'Este servicio todavía no tiene un enlace configurado. La información y los contactos disponibles se muestran en esta descripción.'
    });
  }



  function selectTab(name) {
    if (tabs.indexOf(name) === -1 || (name==='capitania'&&!captainAccess)) return;
    tabs.forEach(function (tab) {
      var pane = document.getElementById('home-panel-' + tab);
      if (pane) {
        var active = tab === name;
        pane.hidden = !active;
        pane.classList.toggle('is-current', active);
      }
    });
    root.querySelectorAll('[data-home-tab]').forEach(function (button) {
      var active = button.getAttribute('data-home-tab') === name;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if(name==='servicios')loadPortalServices();
    if(name==='capitania'){captainSetSubTab('resumen');loadCaptainMeetings();}
    window.scrollTo({ top: 0, behavior: 'auto' });
  }



  function showModal(item) {
    if (!item || !modalLayer) return;
    lastFocused = document.activeElement;
    modalEyebrow.textContent = item.eyebrow;
    modalTitle.textContent = item.title;
    modalCopy.textContent = item.copy;
    modalNote.textContent = item.note || '';
    modalNote.hidden = !item.note;
    modalLayer.hidden = false;
    document.body.classList.add('home-modal-open');
    var close = modalLayer.querySelector('.home-modal__close');
    if (close) close.focus();
  }

  function closeModal() {
    if (!modalLayer) return;
    modalLayer.hidden = true;
    document.body.classList.remove('home-modal-open');
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  root.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;

    var close = target.closest('[data-home-close]');
    if (close) { closeModal(); return; }

    var tab = target.closest('[data-home-tab]');
    if (tab) { selectTab(tab.dataset.homeTab); return; }




    var service = target.closest('[data-home-service]');
    if (service) { openPortalService(portalServicesById[service.dataset.homeService]); return; }












  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if(modalLayer&&!modalLayer.hidden)closeModal();
  });


  // La imagen de demostración se entrega aparte a funcionarios autorizados.
  window.portalAplicarArteDemo = function (datos) {
    if (document.body.getAttribute('data-portal-demo') !== '1' || !datos || datos.clave !== 'voleibol' || typeof datos.url !== 'string') return;
    window.USACH_SELECTION_ART_DATA.voleibol = datos.url;
    setSelectionArtwork('Voleibol Mujeres');
  };
  if (document.body.getAttribute('data-portal-demo') === '1') setSelectionArtwork('Voleibol Mujeres');
  if (document.body.getAttribute('data-portal-demo') === '1') renderPortalServices(demoPortalServices);

  selectTab('inicio');
})();
