/*
 * RitmoVital — detecção e persistência de idioma do site legal.
 *
 * Regras:
 * 1. `?lang=xx` na URL força o idioma (e salva a escolha).
 * 2. Uma escolha salva (clique no seletor) é sempre respeitada.
 * 3. Sem escolha salva, APENAS a página raiz em Português redireciona
 *    automaticamente para o idioma do navegador (EN como fallback).
 *    Links diretos para /en/, /es/, /fr/ e /de/ nunca são redirecionados.
 *
 * Atributos esperados em <html>: data-lang, data-base ('' ou '../'), data-page.
 */
(function () {
  var SUPORTADOS = ['pt', 'en', 'es', 'fr', 'de'];
  var CHAVE = 'ritmovital_lang';
  var raiz = document.documentElement;
  var atual = raiz.getAttribute('data-lang') || 'pt';
  var base = raiz.getAttribute('data-base') || '';
  var pagina = raiz.getAttribute('data-page') || 'index.html';

  function urlPara(lang) {
    return base + (lang === 'pt' ? '' : lang + '/') + pagina;
  }

  function salvar(lang) {
    try { window.localStorage.setItem(CHAVE, lang); } catch (_) { /* modo privado */ }
  }

  function lerSalvo() {
    try { return window.localStorage.getItem(CHAVE); } catch (_) { return null; }
  }

  function redirecionar(lang) {
    if (lang && lang !== atual && SUPORTADOS.indexOf(lang) >= 0) {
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
        salvar(alvo.getAttribute('data-set-lang'));
        return;
      }
      alvo = alvo.parentNode;
    }
  });

  var forcado = null;
  try {
    forcado = new URLSearchParams(window.location.search).get('lang');
  } catch (_) { forcado = null; }

  if (forcado && SUPORTADOS.indexOf(forcado) >= 0) {
    salvar(forcado);
    redirecionar(forcado);
    return;
  }

  var salvo = lerSalvo();
  if (salvo) {
    redirecionar(salvo);
    return;
  }

  if (atual === 'pt' && base === '') {
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    var codigo = String(nav).slice(0, 2).toLowerCase();
    redirecionar(SUPORTADOS.indexOf(codigo) >= 0 ? codigo : 'en');
  }
})();
