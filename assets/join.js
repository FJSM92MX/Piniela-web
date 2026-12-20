/* Piniela · invitación a quiniela (/join/<id>?pin=<pin>, /join/?id=<id> y /join/7039/). JavaScript propio, sin librerías.
   Borrador del 20-dic-2026 (enlace inteligente). Lee el id de la ruta (o de ?id=) y el PIN de ?pin=; solo escribe texto con textContent.
   Qué hace al cargar:
   - Android: arma intent://join/<id>#Intent;scheme=lapiniela;package=com.lapiniela.app;S.browser_fallback_url=<Google Play>;end.
     Con Piniela instalada abre la quiniela en la app; sin ella, Chrome manda solo a Google Play.
   - iPhone y iPad: intenta lapiniela://join/<id>. Si a los 2.5 s la página sigue a la vista (la app no se abrió), manda a App Store.
   - Computadora: no intenta nada; muestra los pasos, el nombre, el código QR y las dos tiendas.
   - Dentro de Instagram, Facebook, TikTok o LinkedIn (iPhone y Android) no intenta solo: muestra el botón y el aviso.
   El intento automático se hace una sola vez por pestaña (sessionStorage), para no rebotar a la tienda al regresar con «Atrás».
   ?abrir=no apaga el intento automático. ?prueba=1 no navega: escribe en <html data-prueba-*> lo que habría hecho (para pruebas).
   La app 1.5.0 entiende lapiniela://join/<id> (ruta app/join/[quinielaId].tsx); NO entiende lapiniela://join?id=<id>. */
(function () {
	'use strict';
	var APP_STORE = 'https://apps.apple.com/mx/app/piniela/id6748330853';
	var GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=com.lapiniela.app&hl=es_MX';
	var PAQUETE_ANDROID = 'com.lapiniela.app';
	var ESPERA_IPHONE_MS = 2500; // deja tiempo de tocar «Abrir» si Safari pregunta «¿Abrir en Piniela?»

	var raiz = document.documentElement;
	var ruta = window.location.pathname || '';
	var enJoin = /^\/join(\/|$)/i.test(ruta);
	var bloqueInvitacion = document.getElementById('invitacion');
	var bloqueNoEncontrada = document.getElementById('no-encontrada');
	if (!bloqueInvitacion) return;
	// En 404.html solo actuamos si la ruta es /join/...
	if (bloqueNoEncontrada && !enJoin) return;

	var params;
	try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
	var leer = function (k) { return params ? (params.get(k) || '') : ''; };

	var m = ruta.match(/^\/join\/(\d{1,12})\/?$/i);
	var fijo = bloqueInvitacion.getAttribute('data-quiniela') || '';
	var id = m ? m[1] : (leer('id').replace(/\D/g, '').slice(0, 12) || fijo.replace(/\D/g, '').slice(0, 12));
	var pin = leer('pin').replace(/[^A-Za-z0-9-]/g, '').slice(0, 16);
	var prueba = leer('prueba') === '1';
	var sinAuto = leer('abrir') === 'no';

	// Quinielas con página propia: /join/?id=7039 (enlaces viejos de la portada y la pauta) pasa a /join/7039/.
	var PAGINAS_PROPIAS = { '7039': '/join/7039/' };
	if (!fijo && id && PAGINAS_PROPIAS[id]) {
		var resto = params ? (function () { params.delete('id'); var q = params.toString(); return q ? '?' + q : ''; })() : '';
		var nueva = PAGINAS_PROPIAS[id] + resto;
		if (leer('prueba') === '1') document.documentElement.setAttribute('data-prueba-pagina', nueva);
		else { window.location.replace(nueva); return; }
	}

	if (bloqueNoEncontrada) {
		bloqueNoEncontrada.hidden = true;
		bloqueInvitacion.hidden = false;
		document.title = 'Únete a tu quiniela | Piniela';
	}

	// ---- Qué teléfono es ----
	var ua = navigator.userAgent || '';
	var esIphone = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
	var esAndroid = !esIphone && /Android/i.test(ua);
	var enAppSocial = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|LinkedInApp/i.test(ua);
	var plataforma = esIphone ? 'iphone' : (esAndroid ? 'android' : 'compu');
	raiz.setAttribute('data-plataforma', plataforma);
	if (enAppSocial) raiz.setAttribute('data-app-social', '1');

	var $ = function (sel) { return bloqueInvitacion.querySelector(sel); };
	var $$ = function (sel) { return bloqueInvitacion.querySelectorAll(sel); };
	var privada = $('[data-si="privada"]');
	var publica = $('[data-si="publica"]');
	var pinTexto = $('[data-pin]');
	var pasoPin = $('[data-paso-pin]');
	var enlaces = $$('[data-abrir-app]');
	var sinId = $('[data-sin-id]');
	var estado = $('[data-estado-apertura]');
	var i;

	// Tiendas: en teléfono solo la suya; en computadora, las dos.
	var tiendas = $$('[data-tienda]');
	for (i = 0; i < tiendas.length; i++) {
		var t = tiendas[i].getAttribute('data-tienda');
		tiendas[i].hidden = !(plataforma === 'compu' || t === plataforma);
	}
	var soloCompu = $$('[data-solo="compu"]');
	for (i = 0; i < soloCompu.length; i++) soloCompu[i].hidden = plataforma !== 'compu';
	var soloTel = $$('[data-solo="telefono"]');
	for (i = 0; i < soloTel.length; i++) soloTel[i].hidden = plataforma === 'compu';
	var avisoSocial = $('[data-aviso-social]');
	if (avisoSocial) avisoSocial.hidden = !enAppSocial;

	if (pin) {
		if (privada) privada.hidden = false;
		if (publica) publica.hidden = true;
		if (pinTexto) pinTexto.textContent = pin;
		if (pasoPin) pasoPin.textContent = 'Es privada: escribe el PIN ' + pin + ', luego tu nombre o apodo, y toca «Continuar».';
	} else {
		if (privada) privada.hidden = true;
		if (publica) publica.hidden = false;
		if (pasoPin) pasoPin.textContent = 'Si es pública no lleva PIN: toca su tarjeta, escribe tu nombre o apodo y toca «Continuar».';
	}

	if (!id) {
		for (i = 0; i < enlaces.length; i++) enlaces[i].hidden = true;
		if (sinId) sinId.hidden = false;
		if (estado) estado.hidden = true;
		return;
	}
	if (sinId) sinId.hidden = true;

	var consulta = pin ? '?pin=' + encodeURIComponent(pin) : '';
	var esquema = 'lapiniela://join/' + id + consulta;
	var intent = 'intent://join/' + id + consulta + '#Intent;scheme=lapiniela;package=' + PAQUETE_ANDROID +
		';S.browser_fallback_url=' + encodeURIComponent(GOOGLE_PLAY) + ';end';
	var destino = esAndroid ? intent : esquema;
	for (i = 0; i < enlaces.length; i++) {
		enlaces[i].setAttribute('href', destino);
		enlaces[i].hidden = false;
	}

	var ir = function (url, que) {
		if (prueba) { raiz.setAttribute('data-prueba-' + que, url); return; }
		window.location.href = url;
	};
	var decir = function (texto) { if (estado) { estado.textContent = texto; estado.hidden = false; } };

	// ---- Intento automático (una vez por pestaña) ----
	if (plataforma === 'compu' || sinAuto) return;
	// Navegadores internos (Instagram, Facebook, TikTok…): no se intenta solo en ninguno de los dos teléfonos. En iPhone lo bloquean;
	// en Android su WebView puede cambiar la página por un error «ERR_UNKNOWN_URL_SCHEME» y la persona pierde los pasos (revisión 20-dic).
	if (enAppSocial) { decir('Toca «Abrir la quiniela en Piniela». Si no pasa nada, abre esta página en ' + (esIphone ? 'Safari' : 'Chrome') + '.'); return; }
	var llave = 'piniela-join-intento-' + id;
	try {
		if (!prueba && window.sessionStorage.getItem(llave)) { decir('Si Piniela no se abrió, toca el botón verde.'); return; }
		window.sessionStorage.setItem(llave, '1');
	} catch (e) { /* sin sessionStorage: se intenta igual */ }

	// Al volver con «Atrás» desde la tienda (página restaurada de la memoria del navegador) no dejar el aviso viejo de «Te llevamos a App Store…».
	window.addEventListener('pageshow', function (ev) { if (ev && ev.persisted) decir('Si Piniela no se abrió, toca el botón verde.'); });
	decir('Abriendo Piniela…');
	if (esAndroid) { ir(intent, 'intento'); return; }

	// iPhone: si la app se abre, la página se oculta y se cancela el envío a App Store.
	var seFue = false;
	var marcar = function () { seFue = true; };
	document.addEventListener('visibilitychange', function () { if (document.hidden) marcar(); });
	window.addEventListener('pagehide', marcar);
	ir(esquema, 'intento');
	window.setTimeout(function () {
		if (seFue || document.hidden) { decir('Si Piniela no se abrió, toca el botón verde.'); return; }
		decir('No encontramos Piniela en este teléfono. Te llevamos a App Store…');
		ir(APP_STORE, 'tienda');
	}, ESPERA_IPHONE_MS);
})();
