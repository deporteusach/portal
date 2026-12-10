(async()=>{
  'use strict';
  const htmlPromise=fetch('./funcionario.html?v='+PORTAL_PAGES_CONFIG.adminRevision,{credentials:'omit',cache:'force-cache',priority:'low'}).then(r=>{if(!r.ok)throw Error('INTERFAZ_NO_DISPONIBLE');return r.text();});
  // La descarga pública y la autenticación son independientes.
  htmlPromise.catch(()=>{});
  try{
    const boot=await PortalPages.bootstrap();
    if(boot.tipo==='funcionario'){
      let html=await htmlPromise;
      const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      html=html.replaceAll('{{SB89_NOMBRE}}',escape(boot.nombre||'Funcionario')).replaceAll('{{SB89_INICIAL}}',escape((boot.nombre||'F').charAt(0).toLocaleUpperCase('es')));
      document.open();document.write(html);document.close();
    }
  }catch(e){window.__SB89_BOOT_ERROR__=e.message;}
})();
// Se reutiliza el control institucional original, sin añadir botones.
document.addEventListener('click',event=>{if(event.target.closest('#institutional-signin')){event.preventDefault();PortalPages.signIn(true);}});
