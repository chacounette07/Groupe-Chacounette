/* Code commun à toutes les pages de chacounette.fr, version 3 */

/* Appareils trop anciens pour ces deux outils : tout s'affiche d'un coup, sans animation à l'arrivée */
if (!window.IntersectionObserver) window.IntersectionObserver = function (f) { var o = this; o.observe = function (e) { setTimeout(function () { f([{ target: e, isIntersecting: true, intersectionRatio: 1 }], o); }); }; o.unobserve = o.disconnect = function () {}; };
if (!window.ResizeObserver) window.ResizeObserver = function (f) { var o = this; function g() { f([], o); } o.observe = function () { addEventListener('resize', g); setTimeout(g); }; o.unobserve = o.disconnect = function () { removeEventListener('resize', g); }; };

/* Défilement doux seulement une fois la page ouverte : un lien direct (widget, partage) arrive tout de suite au bon endroit */
addEventListener('load', function () { setTimeout(function () { document.documentElement.classList.add('doux'); }, 300); });

/* ---- Barre, menu et capsule de verre ---- */
(function () {
  var d = document, html = d.documentElement, menu = d.getElementById('menu'), capsule = d.getElementById('capsule');
  if (!menu || !capsule) return;
  function tous(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  var nav = d.querySelector('.nav'), ouvreurs = tous('.nav>.wrap>.menu-btn,.capsule-menu'), croix = menu.querySelector('.menu-tete .menu-btn');
  var groupes = tous('.groupe', menu), grand = matchMedia('(min-width:861px)'), source = null, minuteur, survol = 0;
  var voile = d.createElement('div'); voile.className = 'voile'; d.body.append(voile);

  function volet(g, o) { g.classList.toggle('ouvert', o); g.firstElementChild.setAttribute('aria-expanded', o); }
  function un(s) { return groupes.some(function (g) { return g.classList.contains('ouvert'); }) || !!s; }
  function montrer(g) { groupes.forEach(function (x) { volet(x, x === g); }); voile.classList.toggle('ouvert', grand.matches && un()); }
  // Le menu complet : plein écran sur téléphone, grande plaque de verre sur ordinateur
  function ouvert() { return menu.classList.contains('ouvert') || menu.classList.contains('plan'); }
  function plein(o, bouton) {
    if (o === ouvert()) return;
    if (o) { source = bouton; groupes.forEach(function (g) { volet(g, !grand.matches && g.classList.contains('ici')); }); }
    else groupes.forEach(function (g) { volet(g, false); });
    menu.classList.toggle(grand.matches ? 'plan' : 'ouvert', o); if (!o) menu.classList.remove('plan', 'ouvert');
    ouvreurs.forEach(function (b) { b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); });
    voile.classList.toggle('ouvert', o && grand.matches);
    if (!grand.matches || !o) html.style.overflow = o ? 'hidden' : '';
    ['main', 'footer', '.suite'].forEach(function (s) { var e = d.querySelector(s); if (e) e.inert = o; });
    if (o) (grand.matches ? menu.querySelector('.panneau a') : croix).focus({ preventScroll: true }); else if (source) { source.focus({ preventScroll: true }); source = null; }
  }
  groupes.forEach(function (g) {
    g.firstElementChild.addEventListener('click', function () { var o = g.classList.contains('ouvert'); if (o && Date.now() - survol < 500) return; montrer(o ? null : g); });
    // À la souris, le volet s'ouvre au survol
    g.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse' || !grand.matches || ouvert()) return; clearTimeout(minuteur); minuteur = setTimeout(function () { survol = Date.now(); montrer(g); }, un() ? 40 : 160); });
    g.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'mouse' || !grand.matches || ouvert()) return; clearTimeout(minuteur); minuteur = setTimeout(function () { montrer(null); }, 280); });
  });
  ouvreurs.forEach(function (b) { b.addEventListener('click', function () { plein(!ouvert(), b); }); });
  croix.addEventListener('click', function () { plein(false); });
  voile.addEventListener('click', function () { plein(false); montrer(null); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) { source = null; plein(false); montrer(null); } });
  grand.addEventListener('change', function () { source = null; plein(false); montrer(null); liens(false); });

  /* La capsule : pages voisines dans une plaque de verre sur téléphone */
  var plus = capsule.querySelector('.capsule-plus'), liste = capsule.querySelector('.capsule-liens');
  function liens(o) { if (!plus) return; liste.classList.toggle('ouvert', o); plus.setAttribute('aria-expanded', o); }
  if (plus) {
    plus.addEventListener('click', function () { liens(!liste.classList.contains('ouvert')); });
    liste.addEventListener('click', function (e) { if (e.target.closest('a')) liens(false); });
    d.addEventListener('pointerdown', function (e) { if (!e.target.closest('.capsule')) liens(false); });
  }
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var g = menu.querySelector('.groupe.ouvert');
    if (ouvert()) plein(false); else if (g) { montrer(null); g.firstElementChild.focus(); } else if (plus && liste.classList.contains('ouvert')) { liens(false); plus.focus(); }
  });
  d.addEventListener('focusin', function (e) { if (grand.matches && !ouvert() && !e.target.closest('.nav')) montrer(null); });
  // Elle se détache quand la barre du haut a disparu
  new IntersectionObserver(function (e) { capsule.classList.toggle('collee', !e[0].isIntersecting); }).observe(nav);
  // Elle devient sombre au-dessus d'une zone sombre, et les barres de Safari prennent la même couleur
  var zones = tous('.noir,.scene,[data-sombre]'), garde;
  function suivre() {
    if (garde) garde.disconnect();
    var y = Math.round(capsule.offsetHeight / 2 + (parseFloat(getComputedStyle(capsule).top) || 8));
    garde = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.dessous = e.isIntersecting; });
      var s = zones.some(function (z) { return z.dessous; }); capsule.classList.toggle('sombre', s); d.body.style.backgroundColor = s ? '#000' : '';
    }, { rootMargin: -y + 'px 0px ' + -(innerHeight - y - 1) + 'px 0px' });
    zones.forEach(function (z) { garde.observe(z); });
  }
  if (zones.length) { var attente; suivre(); addEventListener('resize', function () { clearTimeout(attente); attente = setTimeout(suivre, 150); }); }
  // Sur l'accueil, elle indique la rubrique en cours
  var ancres = tous('.capsule-liens a[href^="#"]').map(function (a) { return [a, d.getElementById(a.getAttribute('href').slice(1))]; }).filter(function (p) { return p[1]; });
  if (ancres.length) {
    var vues = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.lue = e.isIntersecting; });
      var c = ancres.filter(function (p) { return p[1].lue; }).pop();
      ancres.forEach(function (p) { if (p === c) p[0].setAttribute('aria-current', 'true'); else p[0].removeAttribute('aria-current'); });
    }, { rootMargin: '-30% 0px -65% 0px' });
    ancres.forEach(function (p) { vues.observe(p[1]); });
  }

  /* Pied de page : rubriques repliées sur téléphone */
  var colonnes = d.querySelector('footer .colonnes');
  if (colonnes) {
    colonnes.classList.add('pliable');
    tous('h2 button', colonnes).forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', function () { var o = d.getElementById(b.getAttribute('aria-controls')).classList.toggle('ouvert'); b.setAttribute('aria-expanded', o); }); });
  }
})();

/* ---- Le verre : il gonfle sous le doigt, sa lumière suit le geste, et ses bords courbent ce qui passe derrière ---- */
window.Matiere = (function () {
  var d = document, tenu = null, vu = null, x0, y0, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function lumiere(el, e) { var r = el.getBoundingClientRect(); el.style.setProperty('--lx', Math.round(e.clientX - r.left) + 'px'); el.style.setProperty('--ly', Math.round(e.clientY - r.top) + 'px'); }
  function eteindre(el) { if (el) ['--lx', '--ly'].forEach(function (p) { el.style.removeProperty(p); }); }
  function lacher() { if (!tenu) return; tenu.classList.remove('presse'); ['--dx', '--dy', '--sx', '--sy'].forEach(function (p) { tenu.style.removeProperty(p); }); tenu = null; }
  d.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.btn,.souple,.rond'); if (!b || b.disabled || calme) return;
    lacher(); tenu = b; x0 = e.clientX; y0 = e.clientY; lumiere(b, e); b.classList.add('presse');
  }, { passive: true });
  addEventListener('pointermove', function (e) {
    if (tenu) {
      var dx = e.clientX - x0, dy = e.clientY - y0, n = Math.hypot(dx, dy) || 1, k = Math.min(9, n * .14) / n;
      tenu.style.setProperty('--dx', (dx * k).toFixed(1) + 'px'); tenu.style.setProperty('--dy', (dy * k).toFixed(1) + 'px');
      tenu.style.setProperty('--sx', (1.05 + Math.min(.06, Math.abs(dx) / 1100) - Math.min(.04, Math.abs(dy) / 1100)).toFixed(3)); tenu.style.setProperty('--sy', (1.05 + Math.min(.06, Math.abs(dy) / 1100) - Math.min(.04, Math.abs(dx) / 1100)).toFixed(3));
      lumiere(tenu, e);
    } else if (e.pointerType === 'mouse') { var v = e.target.closest && e.target.closest('.btn,.verre'); if (v !== vu) { eteindre(vu); vu = v; } if (v) lumiere(v, e); }
  }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { addEventListener(t, lacher); });

  /* Une goutte de verre glisse sous le choix actif */
  function goutte(c) {
    if (c.goutte) return; var g = c.goutte = d.createElement('i'); g.className = 'goutte'; g.setAttribute('aria-hidden', 'true');
    function placer() {
      if (g.parentNode !== c) c.append(g);
      var b = c.querySelector('[aria-pressed=true],[aria-selected=true]'); g.style.opacity = b && b.offsetWidth ? 1 : 0; if (!b || !b.offsetWidth) return;
      g.style.width = b.offsetWidth + 'px'; g.style.height = b.offsetHeight + 'px'; g.style.transform = 'translate(' + b.offsetLeft + 'px,' + b.offsetTop + 'px)';
    }
    c.classList.add('vivant'); placer();
    new MutationObserver(placer).observe(c, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected', 'hidden'] });
    new ResizeObserver(placer).observe(c);
  }
  Array.prototype.forEach.call(d.querySelectorAll('.choix'), goutte);

  /* Bords qui réfractent. Seuls les navigateurs Chromium savent courber l'arrière-plan d'un élément de page (Safari s'en tient au flou et aux reflets). */
  var defs, numero = 0, chromium = !!(navigator.userAgentData && navigator.userAgentData.brands || []).filter(function (b) { return b.brand === 'Chromium'; }).length;
  function courber(el, epaisseur, force) {
    if (!chromium) return;
    var n = ++numero, W = 0, H = 0;
    if (!defs) { defs = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute'; d.body.append(defs); }
    var place = d.createElementNS('http://www.w3.org/2000/svg', 'g'); defs.append(place);
    function tracer() {
      var w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
      var r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), k = .5, c = d.createElement('canvas'), x, y, i = 0;
      c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); var t = c.getContext('2d'), im = t.createImageData(c.width, c.height), q = im.data;
      for (y = 0; y < c.height; y++) for (x = 0; x < c.width; x++, i += 4) {
        var px = (x + .5) / k - w / 2, py = (y + .5) / k - h / 2, ax = Math.abs(px) - (w / 2 - r), ay = Math.abs(py) - (h / 2 - r), nx, ny, dist;
        if (ax > 0 && ay > 0) { var l = Math.hypot(ax, ay) || 1; dist = r - l; nx = ax / l; ny = ay / l; } else if (ax > ay) { dist = r - ax; nx = 1; ny = 0; } else { dist = r - ay; nx = 0; ny = 1; }
        var s = Math.max(0, 1 - Math.max(0, dist) / epaisseur), a = 1 - Math.sqrt(Math.max(0, 1 - s * s));
        q[i] = 128 - (px < 0 ? -nx : nx) * a * 127; q[i + 1] = 128 - (py < 0 ? -ny : ny) * a * 127; q[i + 2] = 128; q[i + 3] = 255;
      }
      t.putImageData(im, 0, 0);
      place.innerHTML = '<filter id="lentille' + n + '" x="0" y="0" width="' + w + '" height="' + h + '" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="' + c.toDataURL() + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="' + force + '" xChannelSelector="R" yChannelSelector="G"/></filter>';
      el.style.setProperty('--v-lentille', 'url(#lentille' + n + ')'); el.classList.add('courbe');
    }
    var attente; new ResizeObserver(function () { clearTimeout(attente); attente = setTimeout(tracer, 60); }).observe(el);
  }
  var cap = d.getElementById('capsule'); if (cap) courber(cap, 20, 70);

  /* Réglage du pied de page : réduire la transparence */
  var o = d.getElementById('opaque'), CLE = 'chacounette.opaque';
  if (o && window.CSS && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'))) {
    o.parentNode.hidden = false; o.setAttribute('aria-checked', d.documentElement.classList.contains('opaque'));
    o.addEventListener('click', function () { var v = d.documentElement.classList.toggle('opaque'); o.setAttribute('aria-checked', v); try { if (v) localStorage.setItem(CLE, '1'); else localStorage.removeItem(CLE); } catch (e) {} });
  }
  return { goutte: goutte, courber: courber, calme: calme };
})();

/* ---- Petites fonctions utilisées par les pages ---- */
window.Outils = (function () {
  // Envoie un message à l'app iPhone (s'il y en a une)
  function post(name, message) {
    var h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers[name];
    if (!h) return false;
    try { h.postMessage(message); return true; } catch (e) { return false; }
  }
  function estDansAppli() { return /ChacounetteApp/.test(navigator.userAgent); }
  // Numéro du jour (date locale) : identique sur le site et dans le widget
  function jourLocal() {
    var d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function isoJour() { var d = new Date(); return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); }
  function dateFr(iso) {
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  // Texte à insérer dans une page : caractères HTML neutralisés, espaces insécables devant ? ! : ; »
  function echapper(s) {
    s = String(s);
    // « a-t-elle » ne se coupe pas en fin de ligne ; les noms de fichiers et les ancres (sans espace) ne changent pas
    if (/ /.test(s)) s = s.replace(/-(?=(t-)?(elles?|ils?|on|vous|moi|nous|lui)([^\wÀ-ÿ.-]|$))/g, '-\u2060');
    return s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pluriel(n, mot, pl) { return n + ' ' + (n > 1 ? pl || mot + 's' : mot); }
  function melanger(a) { a = a.slice(); for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = a[k]; a[k] = a[j]; a[j] = t; } return a; }
  // Phrase dont l'encre arrive mot à mot au défilement
  function encre(el) { el.innerHTML = el.textContent.split(' ').map(function (m, i) { return '<span style="animation-range:entry ' + (30 + i * 5) + '% cover ' + (18 + i * 3) + '%">' + echapper(m) + '</span>'; }).join(' '); }
  function copier(lien) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(lien).then(
        function () { return 'Lien copié.'; },
        function () { return 'Copie impossible : ' + lien; }
      );
    }
    return Promise.resolve('Copie impossible : ' + lien);
  }
  // Partage : app (feuille de partage iPhone) > navigateur (avec la photo) > navigateur (lien) > copie du lien.
  // Renvoie une promesse avec un petit message à afficher (vide si tout s'est bien passé).
  // opts : { texte, lien, image (adresse) ou blob (image fabriquée sur place), nom }
  function partager(opts) {
    var lien = opts.lien || location.href.split('#')[0];
    var image = opts.image ? new URL(opts.image, location.href).href : null;
    if (post('share', { text: opts.texte, link: lien, image: image })) return Promise.resolve('');
    var nav = window.navigator;
    var avecFichier = ((image || opts.blob) && nav.canShare && nav.share)
      ? (opts.blob ? Promise.resolve(opts.blob) : fetch(image).then(function (r) { return r.blob(); })).then(function (blob) {
          var f = new File([blob], opts.nom || 'chacounette.jpeg', { type: blob.type || 'image/jpeg' });
          if (!nav.canShare({ files: [f] })) throw new Error('pas de partage de fichier');
          return nav.share({ files: [f], title: 'Chacounette', text: opts.texte }).then(function () { return ''; });
        })
      : Promise.reject(new Error('pas de partage de fichier'));
    return avecFichier.catch(function (e) {
      if (e && e.name === 'AbortError') return '';
      if (nav.share) {
        return nav.share({ title: 'Chacounette', text: opts.texte, url: lien }).then(
          function () { return ''; },
          function (e2) { return (e2 && e2.name === 'AbortError') ? '' : copier(lien); }
        );
      }
      return copier(lien);
    });
  }
  // Enregistre une image fabriquée sur place. Sur iPhone et iPad, passe par la feuille de partage (« Enregistrer l'image »).
  function enregistrer(blob, nom) {
    var tactile = navigator.maxTouchPoints > 1 && navigator.canShare;
    if (tactile) {
      var f = new File([blob], nom, { type: blob.type });
      if (navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).then(function () { return ''; }, function (e) { return e && e.name === 'AbortError' ? '' : lienDirect(); });
    }
    return Promise.resolve(lienDirect());
    function lienDirect() {
      var a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      return 'Image enregistrée dans vos téléchargements.';
    }
  }
  // Son emploi du temps, à l'heure de Paris : heure de début, titre, phrase, photo, cadrage, attitude dans la fenêtre dessinée
  var plan = [
    { h: 0, titre: 'Elle dort.', texte: 'Il n’y a rien à voir, et c’est très bien fait.', photo: 'IMG_0358.jpeg', pos: '50% 50%', pose: 'dort', type: 'sieste' },
    { h: 3, titre: 'Un bruit dans le couloir.', texte: 'Ce n’était pas elle.', photo: 'IMG_0421.jpeg', pos: '50% 18%', pose: 'absente', type: 'mystere' },
    { h: 4, titre: 'Elle dort. Encore.', texte: 'Comme si de rien n’était.', photo: 'IMG_0413.jpeg', pos: '50% 45%', pose: 'dort', type: 'sieste' },
    { h: 6, titre: 'Elle attend que quelqu’un se lève.', texte: 'Sans bruit. Mais elle attend.', photo: 'IMG_0109.jpeg', pos: '50% 34%', pose: 'face', type: 'jugement' },
    { h: 7, titre: 'Elle prend son petit déjeuner.', texte: 'Elle soutiendra plus tard qu’on ne lui a rien donné.', photo: 'IMG_0229.jpeg', pos: '50% 22%', pose: 'absente', type: 'repas' },
    { h: 8, titre: 'Elle fait sa toilette.', texte: 'Chaque rayure est vérifiée.', photo: 'IMG_0229.jpeg', pos: '50% 22%', pose: 'dos', type: 'toilette' },
    { h: 9, titre: 'Elle surveille la fenêtre.', texte: 'La rue est sous contrôle.', photo: 'IMG_0019.jpeg', pos: '50% 26%', pose: 'dos', type: 'fenetre' },
    { h: 11, titre: 'Elle se remet de sa matinée.', texte: 'Surveiller une rue, ça use.', photo: 'IMG_0358.jpeg', pos: '50% 50%', pose: 'dort', type: 'sieste' },
    { h: 12, titre: 'Elle regarde votre assiette.', texte: 'Elle ne demande rien. Elle regarde.', photo: 'IMG_0229.jpeg', pos: '50% 22%', pose: 'absente', type: 'repas' },
    { h: 13, titre: 'Elle dort d’un œil.', texte: 'La grande sieste. Prière de ne pas bouger le genou.', photo: 'IMG_0415.jpeg', pos: '40% 50%', pose: 'dort', type: 'sieste' },
    { h: 18, titre: 'Elle juge votre journée.', texte: 'Le verdict restera confidentiel.', photo: 'IMG_0109.jpeg', pos: '50% 34%', pose: 'face', type: 'jugement' },
    { h: 19, titre: 'Elle a trouvé un genou.', texte: 'Vous n’irez nulle part ce soir.', photo: 'IMG_0410.jpeg', pos: '60% 50%', pose: 'dort', type: 'sieste' }
  ];
  function heureParis() {
    var p = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).split(':');
    return +p[0] + p[1] / 60;
  }
  function moment(h) { return plan.filter(function (x) { return x.h <= h; }).pop(); }
  function heureTexte(h) { var m = Math.floor(h * 60 + 1e-6); return Math.floor(m / 60) + ' h ' + deux(m % 60); }

  return { post: post, haptique: function () { post('haptic', 'light'); }, estDansAppli: estDansAppli, jourLocal: jourLocal, isoJour: isoJour, dateFr: dateFr, echapper: echapper, pluriel: pluriel, melanger: melanger, encre: encre,
    partager: partager, enregistrer: enregistrer, plan: plan, heureParis: heureParis, moment: moment, heureTexte: heureTexte };
})();

/* ---- Le dossier du visiteur : quelques compteurs, gardés uniquement dans ce navigateur ---- */
window.Dossier = (function () {
  var CLE = 'chacounette.dossier', d = {};
  try { d = JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) {}
  function garder() { try { localStorage.setItem(CLE, JSON.stringify(d)); } catch (e) {} }
  function relire() { try { d = JSON.parse(localStorage.getItem(CLE)) || d; } catch (e) {} }
  var api = {
    lire: function (n, defaut) { return d[n] === undefined ? defaut : d[n]; },
    mettre: function (n, v) { relire(); d[n] = v; garder(); return v; },
    plus: function (n, q) { relire(); d[n] = (d[n] || 0) + (q === undefined ? 1 : q); garder(); return d[n]; },
    // Garde le meilleur résultat. Renvoie vrai si le record est battu.
    record: function (n, v, petit) { relire(); var a = d[n]; if (a !== undefined && (petit ? v >= a : v <= a)) return false; d[n] = v; garder(); return true; },
    tout: function () { return d; },
    effacer: function () { d = {}; try { localStorage.removeItem(CLE); localStorage.removeItem('chacounette.record'); sessionStorage.removeItem('chacounette.poils'); } catch (e) {} }
  };
  var jour = window.Outils.isoJour(), page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  if (!d.depuis) d.depuis = jour;
  if (d.dernier !== jour) { d.dernier = jour; d.jours = (d.jours || 0) + 1; }
  var h = new Date().getHours(); if (h < 5) d.nuit = (d.nuit || 0) + 1;
  d.pages = d.pages || {}; if (!document.body.dataset.perdu) d.pages[page] = (d.pages[page] || 0) + 1;
  try { var vieux = +localStorage.getItem('chacounette.record'); if (vieux && !(d.quiz >= vieux)) d.quiz = vieux; } catch (e) {}
  garder();
  return api;
})();

/* ---- Les poils : « inclus, partout ». Ils restent sur l'écran jusqu'au passage du rouleau. ---- */
window.Poils = (function () {
  var CLE = 'chacounette.poils', MAX = 140, liste = [], toile, x, bouton, coul = ['#8d8371', '#5a5047', '#c9bda6', '#a79a86'];
  try { liste = JSON.parse(sessionStorage.getItem(CLE)) || []; } catch (e) {}
  function garder() { try { sessionStorage.setItem(CLE, JSON.stringify(liste)); } catch (e) {} }
  function installer() {
    if (toile) return;
    toile = document.createElement('canvas'); toile.id = 'poils'; toile.setAttribute('aria-hidden', 'true');
    bouton = document.createElement('button'); bouton.id = 'rouleau'; bouton.type = 'button'; bouton.className = 'verre';
    document.body.append(toile, bouton); x = toile.getContext('2d');
    bouton.addEventListener('click', nettoyer); addEventListener('resize', taille); taille();
  }
  function taille() { var r = Math.min(devicePixelRatio || 1, 2); toile.width = innerWidth * r; toile.height = innerHeight * r; x.setTransform(r, 0, 0, r, 0, 0); dessiner(-1); }
  // Un poil : position (0 à 1), angle, longueur, courbure, couleur
  function trait(p, dx) {
    var X = p[0] * innerWidth + (dx || 0), Y = p[1] * innerHeight, c = Math.cos(p[2]), s = Math.sin(p[2]), l = p[3], k = p[4];
    x.beginPath(); x.moveTo(X - c * l / 2, Y - s * l / 2); x.quadraticCurveTo(X - s * k, Y + c * k, X + c * l / 2, Y + s * l / 2);
    x.strokeStyle = coul[p[5]]; x.lineWidth = 1.15; x.lineCap = 'round'; x.stroke();
  }
  function dessiner(limite) {
    x.clearRect(0, 0, innerWidth, innerHeight);
    liste.forEach(function (p) { if (p[0] * innerWidth > limite) trait(p); });
    bouton.textContent = 'Passer le rouleau (' + window.Outils.pluriel(liste.length, 'poil') + ')';
    bouton.classList.toggle('vu', liste.length >= 12); bouton.tabIndex = liste.length >= 12 ? 0 : -1;
  }
  function nettoyer() {
    var n = liste.length, t0 = 0, vite = matchMedia('(prefers-reduced-motion:reduce)').matches;
    window.Dossier.plus('rouleau'); window.Dossier.plus('poilsRetires', n);
    if (vite) { liste = []; garder(); dessiner(-1); return; }
    requestAnimationFrame(function passe(t) {
      t0 = t0 || t; var k = Math.min(1, (t - t0) / 900), e = k * k * (3 - 2 * k), bord = e * (innerWidth + 120) - 60;
      dessiner(bord);
      // Le rouleau adhésif : une bande qui traverse l'écran
      var g = x.createLinearGradient(bord - 46, 0, bord + 46, 0);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(236,232,222,.98)'); g.addColorStop(1, 'rgba(196,190,176,.95)');
      x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(bord + 46, 0, 10, innerHeight); x.fillStyle = g; x.fillRect(bord - 46, 0, 92, innerHeight);
      if (k < 1) requestAnimationFrame(passe); else { liste = []; garder(); dessiner(-1); }
    });
  }
  if (liste.length) installer();
  return { ajouter: function (px, py, n) {
    installer();
    for (var i = 0; i < (n || 1) && liste.length < MAX; i++) liste.push([(px + (Math.random() - .5) * 130) / innerWidth, (py + (Math.random() - .5) * 130) / innerHeight, Math.random() * 6.28, 16 + Math.random() * 26, (Math.random() - .5) * 18, Math.floor(Math.random() * 4)].map(function (v) { return Math.round(v * 1e3) / 1e3; }));
    garder(); dessiner(-1);
  }, nombre: function () { return liste.length; } };
})();

/* ---- La locataire du pied de page ---- */
(function () {
  var b = document.querySelector('.pied-chat button'); if (!b) return;
  var o = b.parentNode.querySelector('output'), n = 0, t, mots = ['Chut.', 'Elle dort.', 'Toujours.', 'Vous insistez.', 'Elle fait semblant de ne pas vous entendre.', 'Revenez demain.'];
  b.addEventListener('click', function () {
    o.textContent = mots[Math.min(n++, mots.length - 1)]; o.classList.add('vu'); window.Outils.haptique();
    clearTimeout(t); t = setTimeout(function () { o.classList.remove('vu'); }, 2600);
  });
})();
