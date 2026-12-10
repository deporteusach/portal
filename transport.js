(function(){
  'use strict';
  const cfg=window.PORTAL_PAGES_CONFIG, FLOW='pageslive.oauth', SESSION='pageslive.session';
  const bytes=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const hash=async s=>bytes(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  let pendingSession,bootstrapPromise,initialAccessDelivered=false,initialAccessPromise;
  async function request(body){
    if(!cfg||!cfg.endpoint)throw Error('La versión completa de prueba todavía no está habilitada.');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),330000);
    try{const response=await fetch(cfg.endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),signal:controller.signal});
      if(!response.ok)throw Error('No se pudo comunicar con Apps Script.');const envelope=await response.json();if(!envelope.ok)throw Error(envelope.error||'No se pudo completar la operación.');return envelope.resultado;
    }finally{clearTimeout(timer);}
  }
  async function signIn(explicit){
    if(explicit){sessionStorage.removeItem(FLOW+'.intentos');sessionStorage.removeItem(SESSION);pendingSession=null;bootstrapPromise=null;initialAccessDelivered=false;initialAccessPromise=null;}
    const verifier=bytes(crypto.getRandomValues(new Uint8Array(32))),result=await request({operacion:'auth.iniciar',desafio:await hash(verifier)});
    const target=new URL(result.urlAutorizacion);
    if(target.origin!=='https://accounts.google.com'||target.pathname!=='/o/oauth2/v2/auth'||target.searchParams.get('state')!==result.estado)throw Error('Retorno de autenticación no válido.');
    sessionStorage.setItem(FLOW,JSON.stringify({estado:result.estado,verificador:verifier,vence:Date.now()+300000}));
    location.assign(target.href);return new Promise(()=>{});
  }
  async function session(){
    const query=new URLSearchParams(location.search),code=query.get('code'),state=query.get('state'),error=query.get('error');
    if(code||error){history.replaceState(null,'',location.pathname);const raw=sessionStorage.getItem(FLOW);sessionStorage.removeItem(FLOW);const flow=raw?JSON.parse(raw):null;
      if(error||!flow||flow.estado!==state||flow.vence<=Date.now())throw Error('IDENTIDAD_NO_DISPONIBLE');
      const auth=await request({operacion:'auth.completar',estado:state,codigo:code,verificador:flow.verificador});sessionStorage.setItem(SESSION,JSON.stringify({valor:auth.sesion,vence:Date.now()+auth.venceEn*1000}));return auth.sesion;
    }
    const raw=sessionStorage.getItem(SESSION),stored=raw?JSON.parse(raw):null;
    if(stored&&stored.vence>Date.now())return stored.valor;
    sessionStorage.removeItem(SESSION);
    const loop=JSON.parse(sessionStorage.getItem(FLOW+'.intentos')||'[]').filter(t=>t>Date.now()-600000);
    if(loop.length>=2)throw Error('IDENTIDAD_NO_DISPONIBLE');sessionStorage.setItem(FLOW+'.intentos',JSON.stringify([...loop,Date.now()]));return signIn();
  }
  async function identity(){if(!pendingSession)pendingSession=session().catch(e=>{pendingSession=null;throw e;});return pendingSession;}
  function bootstrap(){
    if(!bootstrapPromise)bootstrapPromise=(async()=>request({operacion:'portal.bootstrap',sesion:await identity()}))().catch(e=>{bootstrapPromise=null;if(e.message==='SESION_INVALIDA'){pendingSession=null;sessionStorage.removeItem(SESSION);}throw e;});
    return bootstrapPromise;
  }
  async function rpc(method,args){
    if(method==='verificarAccesoInicialConIlustracion'&&args.length===0&&!initialAccessDelivered){
      if(!initialAccessPromise)initialAccessPromise=(async()=>{
        try{
          const boot=await bootstrap();
          if(boot.tipo==='funcionario')return new Promise(()=>{});
          if(boot.acceso){initialAccessDelivered=true;return boot.acceso;}
          // Compatible con la reversión a la API v92.
          initialAccessDelivered=true;return rpc(method,args);
        }catch(e){
          initialAccessPromise=null;
          const known=['NO_AUTORIZADO','CUENTA_NO_INSTITUCIONAL','IDENTIDAD_NO_DISPONIBLE'];
          if(known.includes(e.message))return {codigo:e.message,accesoInstitucional:cfg.recovery};
          throw e;
        }
      })();
      return initialAccessPromise;
    }
    const token=await identity();if(!cfg.methods.includes(method))throw Error('Operación no disponible en esta versión.');
    const write=cfg.writes.includes(method),fingerprint=await hash(method+'|'+JSON.stringify(args)),slot='pageslive.request.'+fingerprint;
    let id=write?sessionStorage.getItem(slot):null;if(!id){id=Date.now().toString(36)+'-'+bytes(crypto.getRandomValues(new Uint8Array(32)));if(write)sessionStorage.setItem(slot,id);}
    try{const result=await request({operacion:'portal.rpc',sesion:token,metodo:method,args:args,peticion:id});if(write)sessionStorage.removeItem(slot);return result;}
    catch(e){if(e.message==='SESION_INVALIDA'){pendingSession=null;sessionStorage.removeItem(SESSION);}throw e;}
  }
  function runner(ok,fail,user){return new Proxy({}, {get(_,key){
    if(key==='withSuccessHandler')return fn=>runner(fn,fail,user);
    if(key==='withFailureHandler')return fn=>runner(ok,fn,user);
    if(key==='withUserObject')return value=>runner(ok,fail,value);
    if(!cfg.methods.includes(key))return undefined;
    return (...args)=>{rpc(key,args).then(v=>{if(ok)ok(v,user);},e=>{if(fail)fail(e,user);});};
  }});}
  window.google={script:{get run(){return runner(null,null,undefined);}}};
  window.PortalPages=Object.freeze({rpc,signIn,bootstrap});
})();
