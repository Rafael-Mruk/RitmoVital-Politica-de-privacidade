/*
 * RitmoVital — detecção automática e persistência de idioma do site legal.
 *
 * Regras:
 * 1. `?lang=xx` na URL força o idioma (e salva a escolha); `?lang=auto` volta ao automático.
 * 2. Escolha manual (clique no seletor) é mantida enquanto o idioma do navegador não mudar.
 *    Se o usuário trocar o idioma do navegador depois, a detecção automática volta a valer.
 * 3. Na página raiz (index.html / termos.html) ou após redirecionamento automático,
 *    detecta o idioma preferido do navegador (`navigator.languages`, fallback `en`).
 * 4. Links diretos para /en/, /es/, /fr/ e /de/ são preservados para SEO e links externos.
 *
 * Atributos esperados em <html>: data-lang, data-base ('' ou '../'), data-page.
 */
(function () {
  var SUPORTADOS = ['pt', 'en', 'es', 'fr', 'de'];
  var CHAVE_LANG = 'ritmovital_lang';
  var CHAVE_NAV = 'ritmovital_lang_nav';
  var CHAVE_AUTO = 'ritmovital_auto';

  var raiz = document.documentElement;
  var atual = raiz.getAttribute('data-lang') || 'pt';
  var base = raiz.getAttribute('data-base') || '';
  var pagina = raiz.getAttribute('data-page') || 'index.html';

  function listaIdiomasNavegador() {
    if (navigator.languages && navigator.languages.length > 0) {
      return Array.prototype.slice.call(navigator.languages);
    }
    if (navigator.language) {
      return [navigator.language];
    }
    if (navigator.userLanguage) {
      return [navigator.userLanguage];
    }
    return ['en'];
  }

  function assinaturaNavegador() {
    return listaIdiomasNavegador().join(',').toLowerCase();
  }

  function detectarIdiomaNavegador() {
    var lista = listaIdiomasNavegador();
    for (var i = 0; i < lista.length; i++) {
      var codigo = String(lista[i] || '').trim().slice(0, 2).toLowerCase();
      if (SUPORTADOS.indexOf(codigo) >= 0) {
        return codigo;
      }
    }
    return 'en';
  }

  function urlPara(lang) {
    var destino = (lang === 'pt' ? '' : lang + '/') + pagina;
    if (base === '../') {
      var path = window.location.pathname || '';
      if (new RegExp('/' + atual + '$').test(path)) {
        return destino;
      }
    }
    return base + destino;
  }

  function salvarEscolhaManual(lang) {
    try {
      window.localStorage.setItem(CHAVE_LANG, lang);
      window.localStorage.setItem(CHAVE_NAV, assinaturaNavegador());
    } catch (_) { /* modo privado */ }
    try {
      window.sessionStorage.removeItem(CHAVE_AUTO);
    } catch (_) {}
  }

  function limparEscolhaManual() {
    try {
      window.localStorage.removeItem(CHAVE_LANG);
      window.localStorage.removeItem(CHAVE_NAV);
    } catch (_) {}
  }

  function lerEscolhaManualValida() {
    try {
      var salvo = window.localStorage.getItem(CHAVE_LANG);
      if (!salvo || SUPORTADOS.indexOf(salvo) < 0) return null;
      var navSalvo = window.localStorage.getItem(CHAVE_NAV);
      // Se o usuário mudou o idioma do navegador depois de clicar manualmente
      // (ou se existe valor legado sem navSalvo), volta para a detecção automática.
      if (!navSalvo || navSalvo !== assinaturaNavegador()) {
        limparEscolhaManual();
        return null;
      }
      return salvo;
    } catch (_) {
      return null;
    }
  }

  function marcarAuto() {
    try { window.sessionStorage.setItem(CHAVE_AUTO, '1'); } catch (_) {}
  }

  function veioDeAuto() {
    try { return window.sessionStorage.getItem(CHAVE_AUTO) === '1'; } catch (_) { return false; }
  }

  function redirecionar(lang, ehAuto) {
    if (lang && lang !== atual && SUPORTADOS.indexOf(lang) >= 0) {
      if (ehAuto) marcarAuto();
      window.location.replace(urlPara(lang) + window.location.hash);
      return true;
    }
    return false;
  }

  // Salva a escolha manual feita no seletor de idioma
  document.addEventListener('click', function (evento) {
    var alvo = evento.target;
    while (alvo && alvo !== document) {
      if (alvo.getAttribute && alvo.getAttribute('data-set-lang')) {
        salvarEscolhaManual(alvo.getAttribute('data-set-lang'));
        return;
      }
      alvo = alvo.parentNode;
    }
  });

  function aplicarIdioma() {
    var forcado = null;
    try {
      forcado = new URLSearchParams(window.location.search).get('lang');
    } catch (_) { forcado = null; }

    if (forcado === 'auto') {
      limparEscolhaManual();
      redirecionar(detectarIdiomaNavegador(), true);
      return;
    }

    if (forcado && SUPORTADOS.indexOf(forcado) >= 0) {
      salvarEscolhaManual(forcado);
      redirecionar(forcado, false);
      return;
    }

    var manual = lerEscolhaManualValida();
    if (manual) {
      redirecionar(manual, false);
      return;
    }

    if ((atual === 'pt' && base === '') || veioDeAuto()) {
      redirecionar(detectarIdiomaNavegador(), true);
    }
  }

  aplicarIdioma();

  // Atualiza automaticamente se o usuário trocar o idioma do navegador com a aba aberta
  window.addEventListener('languagechange', function () {
    limparEscolhaManual();
    redirecionar(detectarIdiomaNavegador(), true);
  });
})();
