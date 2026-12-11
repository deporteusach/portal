(function(){
  'use strict';
  const cfg=window.PORTAL_PAGES_CONFIG,FLOW='pageslive.oauth',SESSION='pageslive.session',RENEWAL='pageslive.renewal';
  const bytes=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const hash=async s=>bytes(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  let pendingSession,sessionExpires=0,bootstrapPromise,renewalPromise,lastUser='',sessionLost=false;
  const delivered=new Set(),inFlight=new Map();
  function failure(code){const error=new Error(code);error.code=code;return error;}
  async function request(body,write=false){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),cfg.tiempos[write?'escritura':'lectura']);
    try{
      const response=await fetch(cfg.endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),signal:controller.signal});
      if(!response.ok)throw failure('SIN_CONEXION');
      let envelope;try{envelope=await response.json();}catch(_){throw failure('SIN_CONEXION');}
      if(!envelope.ok)throw failure(envelope.error||'No se pudo completar la operación.');
      return envelope.resultado;
    }catch(error){if(error.name==='AbortError')throw failure('TIEMPO_AGOTADO');if(error instanceof TypeError)throw failure('SIN_CONEXION');throw error;}
    finally{clearTimeout(timer);}
  }
  async function signIn(explicit){
    if(explicit){sessionStorage.removeItem(FLOW+'.intentos');sessionStorage.removeItem(SESSION);pendingSession=null;bootstrapPromise=null;delivered.clear();}
    const verifier=bytes(crypto.getRandomValues(new Uint8Array(32))),result=await request({operacion:'auth.iniciar',desafio:await hash(verifier)}),target=new URL(result.urlAutorizacion);
    if(target.origin!=='https://accounts.google.com'||target.pathname!=='/o/oauth2/v2/auth'||target.searchParams.get('state')!==result.estado)throw failure('RETORNO_INVALIDO');
    sessionStorage.setItem(FLOW,JSON.stringify({estado:result.estado,verificador:verifier,vence:Date.now()+300000}));
    location.assign(target.href);return new Promise(()=>{});
  }
  function acceptSession(auth){sessionExpires=Date.now()+auth.venceEn*1000;sessionStorage.setItem(SESSION,JSON.stringify({valor:auth.sesion,vence:sessionExpires}));return auth.sesion;}
  function notifyRenewal(auth){
    const nonce=sessionStorage.getItem(RENEWAL);if(!nonce)return false;
    sessionStorage.removeItem(RENEWAL);
    const message={tipo:'portal-session-renewed',nonce,sesion:auth.sesion,venceEn:auth.venceEn};
    if(window.opener)window.opener.postMessage(message,location.origin);
    if(window.BroadcastChannel){const channel=new BroadcastChannel('portal-session-'+nonce);channel.postMessage(message);setTimeout(()=>channel.close(),3000);}
    const title=document.getElementById('state-title'),detail=document.getElementById('state-detail');if(title)title.textContent='Sesión reanudada';if(detail)detail.textContent='Puedes volver a la ventana del portal; tu edición permanece allí.';
    window.close();return true;
  }
  async function session(){
    const marker=/^#reanudar=([A-Za-z0-9_-]{43})$/.exec(location.hash);
    if(marker){sessionStorage.setItem(RENEWAL,marker[1]);history.replaceState(null,'',location.pathname);return signIn(true);}
    const query=new URLSearchParams(location.search),code=query.get('code'),state=query.get('state'),error=query.get('error');
    if(code||error){
      history.replaceState(null,'',location.pathname);const raw=sessionStorage.getItem(FLOW);sessionStorage.removeItem(FLOW);const flow=raw?JSON.parse(raw):null;
      if(error||!flow||flow.estado!==state||flow.vence<=Date.now())throw failure('IDENTIDAD_NO_DISPONIBLE');
      const auth=await request({operacion:'auth.completar',estado:state,codigo:code,verificador:flow.verificador});
      if(notifyRenewal(auth))return new Promise(()=>{});
      return acceptSession(auth);
    }
    const raw=sessionStorage.getItem(SESSION),stored=raw?JSON.parse(raw):null;
    if(stored&&stored.vence>Date.now()){sessionExpires=stored.vence;return stored.valor;}
    sessionStorage.removeItem(SESSION);
    const loop=JSON.parse(sessionStorage.getItem(FLOW+'.intentos')||'[]').filter(t=>t>Date.now()-600000);
    if(loop.length>=2)throw failure('IDENTIDAD_NO_DISPONIBLE');sessionStorage.setItem(FLOW+'.intentos',JSON.stringify([...loop,Date.now()]));return signIn();
  }
  function identity(){
    if(sessionLost)return Promise.reject(failure('SESION_INVALIDA'));
    if(pendingSession&&sessionExpires&&Date.now()>=sessionExpires){pendingSession=null;sessionLost=!!lastUser;sessionStorage.removeItem(SESSION);return Promise.reject(failure('SESION_INVALIDA'));}
    if(!pendingSession)pendingSession=session().catch(e=>{pendingSession=null;throw e;});return pendingSession;
  }
  function bootstrap(){
    if(!bootstrapPromise)bootstrapPromise=(async()=>{const result=await request({operacion:'portal.bootstrap',sesion:await identity()});lastUser=result.usuario||lastUser;return result;})().catch(e=>{bootstrapPromise=null;if(e.code==='SESION_INVALIDA'){pendingSession=null;sessionStorage.removeItem(SESSION);}throw e;});
    return bootstrapPromise;
  }
  async function perform(method,args){
    const initial=['verificarAccesoInicialConIlustracion','listarServiciosDeportista','obtenerEspacioCapitanDeportista','listarServiciosAdmin','obtenerEstadoNominaActiva','obtenerPreferenciasNominaFuncionario'];
    if(!args.length&&initial.includes(method)&&!delivered.has(method)){
      const boot=await bootstrap();delivered.add(method);
      if(method==='verificarAccesoInicialConIlustracion'){if(boot.tipo==='funcionario')return new Promise(()=>{});return boot.acceso;}
      if(boot.erroresIniciales?.[method])throw failure(boot.erroresIniciales[method]);
      if(Object.prototype.hasOwnProperty.call(boot.inicial||{},method))return boot.inicial[method];
    }
    if(!cfg.methods.includes(method))throw failure('OPERACION_NO_PERMITIDA');
    const token=await identity(),write=cfg.writes.includes(method),fingerprint=await hash(method+'|'+JSON.stringify(args)),slot='pageslive.request.'+fingerprint;
    let id=write?sessionStorage.getItem(slot):null;
    if(!id){id=Date.now().toString(36)+'-'+bytes(crypto.getRandomValues(new Uint8Array(32)));if(write)sessionStorage.setItem(slot,id);}
    try{const result=await request({operacion:'portal.rpc',sesion:token,metodo:method,args,peticion:id},write);if(write)sessionStorage.removeItem(slot);return result;}
    catch(error){if(error.code==='SESION_INVALIDA'){pendingSession=null;sessionLost=!!lastUser;sessionStorage.removeItem(SESSION);}throw error;}
  }
  function rpc(method,args){
    const key=method+'|'+JSON.stringify(args);if(inFlight.has(key))return inFlight.get(key);
    const promise=perform(method,args).catch(error=>{error.context={method,args};document.dispatchEvent(new CustomEvent('portal-operation-error',{detail:error}));if(window.PortalUI)error.message=PortalUI.text(error);throw error;}).finally(()=>inFlight.delete(key));
    inFlight.set(key,promise);return promise;
  }
  function reauthenticate(){
    if(renewalPromise)return renewalPromise;
    const nonce=bytes(crypto.getRandomValues(new Uint8Array(32)));
    // Abrir por el clic de la persona, antes de cualquier espera de red.
    const popup=window.open(location.origin+location.pathname+'#reanudar='+nonce,'portal-institutional-session','popup,width=520,height=700');
    if(!popup)return Promise.reject(failure('Permite abrir la ventana de inicio de sesión para continuar. Tu edición se conserva.'));
    renewalPromise=new Promise((resolve,reject)=>{
      let validating=false;const channel=window.BroadcastChannel?new BroadcastChannel('portal-session-'+nonce):null;
      const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',onMessage);if(channel)channel.close();renewalPromise=null;};
      async function received(data){
        if(validating||data?.tipo!=='portal-session-renewed'||data.nonce!==nonce||!/^[A-Za-z0-9_-]{43}$/.test(data.sesion)||data.venceEn!==900)return;
        validating=true;
        try{
          const boot=await request({operacion:'portal.bootstrap',sesion:data.sesion});
          if(!lastUser||!boot.usuario||boot.usuario!==lastUser)throw failure('Inicia sesión con la misma cuenta institucional para recuperar esta edición.');
          if(boot.tipo!=='funcionario'&&boot.acceso?.autorizado!==true)throw failure('NO_AUTORIZADO');
          acceptSession({sesion:data.sesion,venceEn:data.venceEn});sessionLost=false;pendingSession=Promise.resolve(data.sesion);bootstrapPromise=Promise.resolve(boot);lastUser=boot.usuario;delivered.clear();cleanup();resolve();
        }catch(error){cleanup();reject(error);}
      }
      function onMessage(event){if(event.origin===location.origin&&event.source===popup)received(event.data);}
      window.addEventListener('message',onMessage);if(channel)channel.onmessage=event=>received(event.data);
      const timer=setTimeout(()=>{cleanup();reject(failure('No se completó el inicio de sesión. Puedes intentarlo otra vez; tu edición sigue en esta ventana.'));},240000);
    });return renewalPromise;
  }
  function runner(ok,fail,user){return new Proxy({},{get(_,key){
    if(key==='withSuccessHandler')return fn=>runner(fn,fail,user);
    if(key==='withFailureHandler')return fn=>runner(ok,fn,user);
    if(key==='withUserObject')return value=>runner(ok,fail,value);
    if(!cfg.methods.includes(key))return undefined;
    return(...args)=>{rpc(key,args).then(value=>{if(ok)ok(value,user);},error=>{if(fail)fail(error,user);});};
  }});}
  window.google={script:{get run(){return runner(null,null,undefined);}}};
  window.PortalPages=Object.freeze({rpc,signIn,bootstrap,reauthenticate});
})();
