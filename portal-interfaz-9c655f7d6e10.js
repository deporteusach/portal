
(function () {
  'use strict';
  var main = document.getElementById('loading-view');
  var portal = document.getElementById('portal-view');
  var block = document.querySelector('.message-block');
  var title = document.getElementById('state-title');
  var detail = document.getElementById('state-detail');
  var status = document.getElementById('status-text');
  var retry = document.getElementById('retry-button');
  var institutionalSignIn = document.getElementById('institutional-signin');
  var requestId = 0;
  var timer = null;

  var views = {
    loading: {
      eyebrow: '', title: 'Comprobando tu identidad...',
      detail: 'Estamos verificando tu cuenta institucional.', status: 'Comprobando tu identidad...', icon: 'spinner', retry: false
    },
    demoLoading: {
      eyebrow: 'VISTA DE DEMOSTRACIÓN', title: 'Preparando vista previa...',
      detail: 'Se mostrarán datos de ejemplo. No se verificará ninguna nómina.',
      status: 'Cargando la demostración', icon: 'spinner', retry: false
    },
    demoReady: {
      eyebrow: 'VISTA DE DEMOSTRACIÓN', title: '¡Vista previa lista!',
      detail: 'Redirigiendo al panel de ejemplo...',
      status: 'Sin autorización real · Solo datos ficticios', icon: 'check', retry: false
    },
    authorized: {
      eyebrow: '', title: 'Acceso autorizado',
      detail: 'Ingresando al portal…', status: 'Acceso autorizado', icon: 'check', retry: false
    },
    pending: {
      eyebrow: 'CONFIGURACIÓN EN PROCESO', title: 'Tu cuenta fue identificada',
      detail: 'Aún falta conectar la nómina oficial para verificar si tienes acceso.',
      status: 'La autorización todavía no está habilitada', icon: 'info', retry: true
    },
    unavailable: {
      eyebrow: 'IDENTIDAD NO DISPONIBLE', title: 'No pudimos identificar tu cuenta',
      detail: 'Google no entregó tu identidad. Si no tienes una sesión USACH activa, puedes iniciar sesión con tu cuenta institucional y volver al portal.',
      status: 'No se concedió acceso', icon: 'info', retry: true
    },
    personalAccount: {
      eyebrow: 'CUENTA INSTITUCIONAL REQUERIDA', title: 'Utiliza tu cuenta USACH',
      detail: 'Google identificó una cuenta que no es institucional. Utiliza tu cuenta @usach.cl para volver al portal.',
      status: 'No se concedió acceso', icon: 'info', retry: true
    },
    denied: {
      eyebrow: 'ACCESO RESTRINGIDO', title: 'Acceso no autorizado',
      detail: 'Tu cuenta no está autorizada en la nómina vigente. Si crees que es un error, contacta al Departamento de Deportes.',
      status: 'No se concedió acceso', icon: 'info', retry: true
    },
    rosterIssue: {
      eyebrow: 'NÓMINA EN REVISIÓN', title: 'No podemos validar tus datos todavía',
      detail: 'La nómina o el registro asociado a tu cuenta necesita una revisión del Departamento de Deportes.',
      status: 'No se concedió acceso', icon: 'info', retry: true
    },
    error: {
      eyebrow: 'NO SE PUDO COMPLETAR', title: 'No pudimos verificar el acceso',
      detail: 'Hubo un problema de conexión. Revisa tu conexión a internet e inténtalo de nuevo.',
      status: 'Verificación incompleta', icon: 'info', retry: true
    }
  };

  function render(state) {
    var view = views[state] || views.error;
    block.dataset.state = state;
    title.textContent = view.title;
    detail.textContent = view.detail;
    status.textContent = view.status;
    retry.hidden = !view.retry;
    institutionalSignIn.hidden = true;
    institutionalSignIn.removeAttribute('href');
    // El indicador de la opción 01 se controla con el estado en CSS.
    // No sustituir su SVG ni repetir la animación tras cada render.
  }

  // Solo después de una respuesta de identidad del servidor y por acción del
  // usuario. Sin redirecciones automáticas, cookies ni cambios de cuenta ocultos.
  function offerInstitutionalSignIn(result) {
    try {
      var entry = new URL(result.accesoInstitucional);
      var destination = new URL(entry.searchParams.get('continue'));
      if (entry.origin !== 'https://www.google.com' || entry.pathname !== '/a/usach.cl/ServiceLogin' ||
          destination.origin !== 'https://script.google.com' ||
          !/^\/a\/macros\/usach\.cl\/s\/[A-Za-z0-9_-]+\/exec$/.test(destination.pathname) ||
          destination.search || destination.hash || entry.hash) return;
      institutionalSignIn.href = entry.href;
      institutionalSignIn.textContent = result.codigo === 'CUENTA_NO_INSTITUCIONAL'
        ? 'Usar mi cuenta institucional USACH' : 'Iniciar sesión institucional USACH';
      institutionalSignIn.hidden = false;
    } catch (err) {
      // Un enlace ausente o inválido no autoriza ni inicia otra navegación.
    }
  }

  function enterPortal(id) {
    if (id !== requestId) return;
    main.hidden = true;
    portal.hidden = false;
    document.title = 'Portal de Selecciones Deportivas | USACH';
  }

  function handleResponse(result, id) {
    if (id !== requestId) return;
    window.clearTimeout(timer);
    // Una respuesta del servidor debe autorizar explícitamente después de
    // validar la identidad, la nómina semestral y la lista de bajas.
    if (result && result.codigo === 'AUTORIZADO' && result.autorizado === true && result.perfil && Array.isArray(result.perfil.selecciones) && result.perfil.selecciones.length) {
      // Solo el arte de la selección ya autorizada acompaña al perfil.
      // Nunca se debe usar esta ilustración como criterio de acceso.
      if (result.ilustracion && result.ilustracion.clave && typeof result.ilustracion.url === 'string' && window.USACH_SELECTION_ART_DATA) {
        window.USACH_SELECTION_ART_DATA[result.ilustracion.clave] = result.ilustracion.url;
      }
      // El perfil contiene únicamente los datos de la persona autenticada.
      if (typeof window.applyPortalProfile === 'function') window.applyPortalProfile(result.perfil);
      render('authorized');
      window.setTimeout(function () { enterPortal(id); }, 1150);
    } else if (result && result.codigo === 'NOMINA_PENDIENTE') {
      render('pending');
    } else if (result && result.codigo === 'IDENTIDAD_NO_DISPONIBLE') {
      render('unavailable');
      offerInstitutionalSignIn(result);
    } else if (result && result.codigo === 'CUENTA_NO_INSTITUCIONAL') {
      render('personalAccount');
      offerInstitutionalSignIn(result);
    } else if (result && result.codigo === 'NO_AUTORIZADO') {
      render('denied');
    } else if (result && result.codigo === 'NOMINA_REQUIERE_REVISION') {
      render('rosterIssue');
    } else if (result && result.codigo === 'ERROR_VERIFICACION') {
      render('error');
    } else {
      render('error');
    }
  }

  function check() {
    requestId++;
    var id = requestId;
    window.clearTimeout(timer);
    main.hidden = false;
    portal.hidden = true;
    render('loading');

    // DEMOSTRACIÓN EXPLÍCITA. Solo renderiza HTML con contenido FICTICIO.
    // No llama a verificarAccesoInicial, no devuelve AUTORIZADO, ni habilita APIs.
    // El acceso habitual sigue bloqueado hasta la validación de nómina.
    if (document.body.getAttribute('data-portal-demo') === '1') {
      render('demoLoading');
      // La demostración solo entrega arte después de verificar al funcionario.
      if (window.google && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(function (datos) {
            if (id === requestId && typeof window.portalAplicarArteDemo === 'function') window.portalAplicarArteDemo(datos);
          })
          .withFailureHandler(function () {})
          .obtenerIlustracionDemoFuncionario();
      }
      window.setTimeout(function () {
        if (id !== requestId) return;
        render('demoReady');
        window.setTimeout(function () { enterPortal(id); }, 1100);
      }, 1000);
      return;
    }

    // La siguiente variable SOLO existe en el archivo de vista previa LOCAL,
    // que queda fuera de src y no es enviada a Apps Script con clasp.
    if (window.__PORTAL_LOCAL_PREVIEW__ === true) {
      window.setTimeout(function () { handleResponse({codigo:'NOMINA_PENDIENTE'},id); }, 2100);
      return;
    }

    if (!window.google || !google.script || !google.script.run) {
      render('error');
      detail.textContent = 'Abre esta pantalla desde la aplicación web de Google Apps Script.';
      return;
    }

    timer = window.setTimeout(function () {
      if (id !== requestId) return;
      requestId++;
      render('error');
      detail.textContent = 'La verificación tardó demasiado. Puedes intentarlo nuevamente.';
    }, (window.PORTAL_PAGES_CONFIG?.tiempos?.lectura||30000));

    google.script.run
      .withSuccessHandler(function (r) { handleResponse(r,id); })
      .withFailureHandler(function () {
        if (id !== requestId) return;
        window.clearTimeout(timer);
        render('error');
      })
      .verificarAccesoInicialConIlustracion();
  }

  retry.addEventListener('click', check);
  window.portalPreviewState = function (state) {
    if (window.__PORTAL_LOCAL_PREVIEW__ !== true) return;
    requestId++;
    window.clearTimeout(timer);
    main.hidden = false;portal.hidden = true;
    render(state);
    if (state === 'authorized') {
      var id=requestId;
      window.setTimeout(function () { enterPortal(id); }, 1150);
    }
  };
  check();
})();
