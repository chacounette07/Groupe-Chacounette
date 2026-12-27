/* Code commun à toutes les pages de chacounette.fr, version 3.6 */

/* Appareils trop anciens pour ces deux outils : tout s'affiche d'un coup, sans animation à l'arrivée */
if (!window.IntersectionObserver) window.IntersectionObserver = function (f) { var o = this; o.observe = function (e) { setTimeout(function () { f([{ target: e, isIntersecting: true, intersectionRatio: 1 }], o); }); }; o.unobserve = o.disconnect = function () {}; };
if (!window.ResizeObserver) window.ResizeObserver = function (f) { var o = this; function g() { f([], o); } o.observe = function () { addEventListener('resize', g); setTimeout(g); }; o.unobserve = o.disconnect = function () { removeEventListener('resize', g); }; };

/* Défilement doux seulement une fois la page ouverte : un lien direct (widget, partage) arrive tout de suite au bon endroit */
addEventListener('load', function () { setTimeout(function () { document.documentElement.classList.add('doux'); }, 300); });

/* Le cadre de sélection sert au clavier : il ne s'affiche pas après un toucher ou un clic */
(function () {
  var h = document.documentElement;
  addEventListener('pointerdown', function () { h.classList.add('doigt'); }, true);
  addEventListener('keydown', function () { h.classList.remove('doigt'); }, true);
})();

/* ---- Barre, menu et capsule de verre ---- */
(function () {
  var d = document, html = d.documentElement, menu = d.getElementById('menu'), capsule = d.getElementById('capsule');
  if (!menu || !capsule) return;
  function tous(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  var nav = d.querySelector('.nav'), ouvreurs = tous('.nav>.wrap>.menu-btn,.capsule-menu'), corps = menu.querySelector('.menu-corps');
  var groupes = tous('.groupe', menu), grand = matchMedia('(min-width:861px)'), source = null, minuteur = 0, epingle = false, depart = 0, tab = false, fin = 0, quand = 0, pose0 = null, avale = 0;
  var voile = d.createElement('div'), sombre = nav.classList.contains('sombre'); voile.className = 'voile'; d.body.append(voile);
  function viser(e) { e.focus({ preventScroll: true, focusVisible: !html.classList.contains('doigt') }); }

  /* Les volets de la barre du haut, sur ordinateur et tablette couchée.
     À la souris, comme sur apple.com : un volet s'ouvre au survol et se referme quand elle s'en va.
     Au doigt, il s'ouvre en touchant son bouton, et se referme en le retouchant, ou en touchant la page. */
  function volet(g, o) { g.classList.toggle('ouvert', o); g.firstElementChild.setAttribute('aria-expanded', o); }
  function actif() { return menu.querySelector('.groupe.ouvert'); }
  function defile() { return Math.max(0, scrollY); }
  function annuler() { clearTimeout(minuteur); minuteur = 0; }
  function montrer(g, fixe) {
    annuler(); epingle = !!(g && fixe); depart = defile(); groupes.forEach(function (x) { volet(x, x === g); }); suite();
    voile.classList.toggle('ouvert', ouvert() || (grand.matches && !!g)); // sur téléphone, on déplie une rubrique du menu complet : le voile reste
  }
  // Le menu complet : une plaque de verre sous la barre. Les deux traits ne bougent pas : ils l'ouvrent et le referment. Toucher la page autour, ou Échap, le referme aussi
  function ouvert() { return menu.classList.contains('ouvert') || menu.classList.contains('plan'); }
  function plein(o, bouton) {
    if (o === ouvert()) return;
    annuler(); epingle = false; if (o) liens(false);
    if (o) { source = bouton; groupes.forEach(function (g) { volet(g, !grand.matches && g.classList.contains('ici')); }); }
    else groupes.forEach(function (g) { volet(g, false); });
    // Ouvert depuis la capsule, il se pose sous elle, et elle passe devant le voile (jusqu'à ce que celui-ci ait fini de s'éteindre)
    var bas = capsule.contains(source); clearTimeout(fin);
    if (o) html.classList.toggle('par-capsule', bas); else fin = setTimeout(function () { html.classList.remove('par-capsule'); }, 320);
    menu.classList.toggle(grand.matches ? 'plan' : 'ouvert', o); if (!o) menu.classList.remove('plan', 'ouvert');
    // Il en prend aussi les couleurs : clair sur une page claire, sombre sur une page sombre
    nav.classList.toggle('sombre', o && bas ? capsule.classList.contains('sombre') : sombre);
    html.classList.toggle('menu-ouvert', o); corps.scrollTop = 0; suite(); quand = performance.now();
    ouvreurs.forEach(function (b) { b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu'); });
    groupes.forEach(function (g) { g.firstElementChild.tabIndex = o && grand.matches ? -1 : 0; });
    // La page ne défile plus dessous, ni au doigt, ni à la molette
    voile.classList.toggle('ouvert', o); html.style.overflow = o && !matchMedia('(hover:hover)').matches ? 'hidden' : '';
    [voile, nav, capsule].forEach(function (e) { if (o) e.addEventListener('wheel', molette, { passive: false }); else e.removeEventListener('wheel', molette); });
    // Tout le reste de la page est hors d'atteinte tant que le menu est ouvert, sauf la barre qui l'a ouvert
    tous('body>*').forEach(function (e) { if (!/SCRIPT|STYLE/.test(e.tagName)) e.inert = o && e !== nav && e !== voile && !(bas && e === capsule); });
    tous('.nav>.wrap>*').forEach(function (e) { if (e !== menu) e.inert = o && bas; });
    // Au clavier, on reste sur les deux traits : la même touche referme. Au doigt et à la souris, la lecture d'écran entre dans le menu
    if (o) { menu.tabIndex = -1; if (html.classList.contains('doigt')) menu.focus({ preventScroll: true }); } else { menu.removeAttribute('tabindex'); if (source) { viser(source); source = null; } }
  }
  function fermer() { plein(false); montrer(null); }
  // La liste dépasse-t-elle encore en bas ?
  function suite() { corps.classList.toggle('encore', ouvert() && corps.scrollHeight - corps.scrollTop - corps.clientHeight > 6); }
  corps.addEventListener('scroll', suite, { passive: true }); addEventListener('resize', suite);
  function molette(e) { if (e.cancelable && !(corps.contains(e.target) && corps.scrollHeight > corps.clientHeight + 1)) e.preventDefault(); }
  // La souris, pas le doigt, et seulement quand les volets existent
  function survole(e) { return e.pointerType === 'mouse' && grand.matches && !ouvert(); }
  function bientot(f, t) { annuler(); minuteur = setTimeout(function () { minuteur = 0; f(); }, t); }
  groupes.forEach(function (g) {
    // Premier clic : le volet s'ouvre, ou reste ouvert s'il l'était déjà. Un autre clic, plus tard : il se ferme
    g.firstElementChild.addEventListener('click', function (e) {
      if (e.detail > 1 || menu.classList.contains('plan')) return;
      montrer(g.classList.contains('ouvert') && (epingle || !grand.matches) ? null : g, true);
    });
    g.addEventListener('pointerenter', function (e) { if (survole(e)) { if (g.classList.contains('ouvert')) annuler(); else bientot(function () { montrer(g); }, 160); } });
    g.addEventListener('pointerleave', function (e) { if (survole(e)) partir(); });
  });
  // La souris n'est plus sur un bouton ni sur un volet : il se ferme, avec juste le temps de couper un angle pour y revenir
  function partir() { annuler(); if (actif()) bientot(function () { montrer(null); }, 300); }
  // Si le navigateur a oublié de dire qu'elle était partie, son premier mouvement sur la page le dit
  voile.addEventListener('pointermove', function (e) { if (!minuteur && survole(e)) partir(); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) { source = null; fermer(); } });
  // Un double-clic sur les deux traits ouvre le menu, il ne l'ouvre pas pour le refermer aussitôt
  ouvreurs.forEach(function (b) { b.addEventListener('click', function () { if (!ouvert() || performance.now() - quand > 300) plein(!ouvert(), b); }); });
  // En dehors, tout referme : toucher ou cliquer la page, y faire glisser le doigt, toucher le reste de la barre
  voile.addEventListener('click', fermer);
  voile.addEventListener('pointerdown', function (e) { pose0 = [e.clientX, e.clientY]; });
  voile.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' && pose0 && Math.abs(e.clientX - pose0[0]) + Math.abs(e.clientY - pose0[1]) > 14) { pose0 = null; fermer(); } });
  [nav, capsule].forEach(function (b) { b.addEventListener('click', function (e) { if (!e.target.closest('.groupe,.menu.ouvert,.menu.plan,.menu-btn,.capsule-menu')) fermer(); }); });
  // Un volet part avec la barre du haut : il se ferme si l'on descend dans la page, jamais si elle remonte ou rebondit
  addEventListener('scroll', function () { depart = Math.min(depart, defile()); if (grand.matches && !ouvert() && actif() && defile() - depart > 40) montrer(null); }, { passive: true });
  grand.addEventListener('change', function () { source = null; fermer(); liens(false); });

  /* La capsule : pages voisines dans une plaque de verre sur téléphone */
  var plus = capsule.querySelector('.capsule-plus'), liste = capsule.querySelector('.capsule-liens');
  function liens(o) { if (!plus) return; liste.classList.toggle('ouvert', o); plus.setAttribute('aria-expanded', o); }
  if (plus) {
    plus.addEventListener('click', function () { liens(!liste.classList.contains('ouvert')); });
    liste.addEventListener('click', function (e) { if (e.target.closest('a')) liens(false); });
    // Toucher la page referme la liste, et rien d'autre : le lien ou le bouton qui se trouvait sous le doigt ne se déclenche pas
    d.addEventListener('pointerdown', function (e) { avale = liste.classList.contains('ouvert') && !e.target.closest('.capsule') ? performance.now() : 0; if (avale) liens(false); });
    d.addEventListener('click', function (e) { if (avale && performance.now() - avale < 1200) { e.preventDefault(); e.stopPropagation(); } avale = 0; }, true);
  }
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var g = actif();
    if (ouvert()) plein(false); else if (g) { montrer(null); g.firstElementChild.focus(); } else if (plus && liste.classList.contains('ouvert')) { liens(false); plus.focus(); }
  });
  // Dans le menu complet, la touche Tab fait le tour : les deux traits, puis chaque ligne, puis les deux traits
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !source || !ouvert()) return;
    var l = tous('a,button', menu).filter(function (x) { return x.tabIndex >= 0 && x.getClientRects().length; }), n = l.indexOf(d.activeElement);
    var vers = d.activeElement === source ? l[e.shiftKey ? l.length - 1 : 0] : e.shiftKey ? (n < 1 ? source : null) : n === l.length - 1 ? source : null;
    if (vers) { e.preventDefault(); vers.focus(); }
  });
  // Au clavier, quitter la barre avec la touche Tab referme le volet. Le retour de la fenêtre au premier plan, lui, ne ferme rien
  d.addEventListener('keydown', function (e) { tab = e.key === 'Tab'; }, true); d.addEventListener('pointerdown', function () { tab = false; }, true); addEventListener('blur', function () { tab = false; });
  d.addEventListener('focusin', function (e) { if (tab && grand.matches && !ouvert() && actif() && !e.target.closest('.nav')) montrer(null); });
  // Safari 26 décale parfois la page sous sa barre d'adresse sans la prévenir : la capsule et le menu redescendent d'autant
  var vv = window.visualViewport, cale = 0;
  function caler() {
    var saisie = /^(INPUT|TEXTAREA|SELECT)$/.test((d.activeElement || {}).tagName), y = vv.scale > 1.02 || saisie ? 0 : Math.round(Math.min(60, Math.max(0, vv.offsetTop)));
    if (y !== cale) { cale = y; html.style.setProperty('--decale', y + 'px'); }
  }
  if (vv) ['resize', 'scroll'].forEach(function (t) { vv.addEventListener(t, caler); });
  // Elle se détache quand la barre du haut s'en va, avant que son menu ne devienne intouchable
  var partie = false, detacher = function () { capsule.classList.toggle('collee', partie); };
  new IntersectionObserver(function (e) { partie = e[e.length - 1].intersectionRatio < .7; detacher(); }, { threshold: [0, .7] }).observe(nav);
  // La hauteur où elle se pose, même quand elle est en train de filer
  function pose() { var f = capsule.classList.contains('file'); if (f) capsule.classList.remove('file'); var y = parseFloat(getComputedStyle(capsule).top) || 14; if (f) capsule.classList.add('file'); return y; }
  // Une bande de l'écran à surveiller, même quand le site est affiché dans le cadre d'une autre page
  function guetter(f, o) { o.root = d; try { return new IntersectionObserver(f, o); } catch (e) { delete o.root; return new IntersectionObserver(f, o); } }
  // Elle devient sombre au-dessus d'une zone sombre, et les barres de Safari prennent la même couleur
  var zones = tous('.noir,.scene,[data-sombre],.soft,footer'), garde;
  function suivre() {
    if (garde) garde.disconnect();
    var y = Math.round(capsule.offsetHeight / 2 + pose());
    garde = guetter(function (es) {
      es.forEach(function (e) { e.target.dessous = e.isIntersecting; });
      var ici = zones.filter(function (z) { return z.dessous; }), s = ici.some(function (z) { return !z.matches('.soft,footer') || z.matches('.noir'); });
      capsule.classList.toggle('sombre', s); capsule.classList.toggle('douce', !s && ici.length > 0); d.body.style.backgroundColor = s ? '#000' : '';
    }, { rootMargin: -y + 'px 0px ' + -(innerHeight - y - 1) + 'px 0px' });
    zones.forEach(function (z) { garde.observe(z); });
  }
  if (zones.length) { var attente; suivre(); addEventListener('resize', function () { clearTimeout(attente); attente = setTimeout(suivre, 150); }); }
  // Sur l'accueil, elle indique la rubrique en cours
  var ancres = tous('.capsule-liens a[href^="#"]').map(function (a) { return [a, d.getElementById(a.getAttribute('href').slice(1))]; }).filter(function (p) { return p[1]; });
  if (ancres.length) {
    var vues = guetter(function (es) {
      es.forEach(function (e) { e.target.lue = e.isIntersecting; });
      var c = ancres.filter(function (p) { return p[1].lue; }).pop();
      ancres.forEach(function (p) { if (p === c) p[0].setAttribute('aria-current', 'true'); else p[0].removeAttribute('aria-current'); });
    }, { rootMargin: '-30% 0px -65% 0px' });
    ancres.forEach(function (p) { vues.observe(p[1]); });
  }

  /* Rien de ce qui se lit ne passe sous la barre.
     En descendant, elle s'écarte dès qu'un texte arrive à sa hauteur, plus tôt si l'on va vite : il file jusqu'en haut de l'écran, entier. À l'arrêt, elle revient si la place est libre.
     En remontant, ou si la souris va la chercher, elle revient tout de suite : chaque texte situé dessous s'efface alors en entier, jamais coupé.
     Puis, si l'on s'arrête sur un texte ainsi effacé, c'est elle qui repart et lui qui revient. */
  (function () {
    if (!window.IntersectionObserverEntry || !Element.prototype.animate) return;
    var BLOC = 'h1,h2,h3,h4,p,li,dt,dd,th,td,figcaption,summary,legend,label,output,button,a.btn,.fleche', calmes = matchMedia('(prefers-reduced-motion:reduce)').matches;
    var textes = [], sale = true, releve = 0, barre = true, avant = scrollY, elan = 0, vitesse = 0, quand = 0, repos, bande, abord, seuil = 0;
    var racines = tous('main,.suite,footer');
    function collee() { return capsule.classList.contains('collee'); }
    // Tout ce qui porte du texte, par bloc entier. Les dessins et les fenêtres de dialogue ne comptent pas
    function relever() {
      sale = false; releve = Date.now();
      textes = textes.filter(function (t) { if (t.isConnected) return true; bande.unobserve(t); abord.unobserve(t); return false; });
      racines.forEach(function (r) {
        var n, w = d.createTreeWalker(r, NodeFilter.SHOW_TEXT);
        while ((n = w.nextNode())) {
          if (!/\S/.test(n.data)) continue;
          var e = n.parentElement.closest(BLOC) || n.parentElement; e = e.closest('.choix,.titre') || e;
          if (e.suivi || e.closest('svg,script,style,noscript,template,dialog,.vh') || (e.closest('[aria-hidden=true]') && !e.matches('.geant'))) continue;
          e.suivi = true; textes.push(e); bande.observe(e); abord.observe(e);
        }
      });
    }
    // Un texte se lit-il à la hauteur de la barre ? va-t-il y arriver avant qu'elle ait eu le temps de partir (un tiers de seconde) ?
    function occupee() { return textes.some(function (t) { return t.dessous && t.getBoundingClientRect().bottom > 2; }); }
    function attendue() { var loin = seuil + 45 + vitesse * 320; return textes.some(function (t) { return t.proche && t.getBoundingClientRect().top < loin; }); }
    function eteindre(t, o) {
      if (!!t.eteint === o) return; t.eteint = o;
      if (t.jeu) t.jeu.cancel(); var plein = getComputedStyle(t).opacity, jeu = t.jeu = t.animate({ opacity: o ? [plein, 0] : [0, plein] }, { duration: calmes ? 1 : o ? 180 : 280, easing: 'ease', fill: o ? 'forwards' : 'none' });
      if (!o) jeu.onfinish = function () { if (t.jeu === jeu) t.jeu = null; };
    }
    // Tout en haut de la page, un titre la suit de près : elle s'en va avec lui, comme n'importe quelle ligne, et ne devient une capsule de verre qu'en revenant
    function entrer() {
      var y = capsule.getBoundingClientRect().top; capsule.classList.remove('file'); capsule.classList.add('collee'); y -= capsule.getBoundingClientRect().top;
      if (y < -1 && !calmes) capsule.animate({ translate: ['0 ' + y + 'px', '0 0'], opacity: [y < -40 ? 0 : 1, 1] }, { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
    function regler() {
      if (!partie) capsule.classList.toggle('collee', false); else if (barre && !collee()) entrer(); // « toggle » : « remove » compterait comme un changement, même sans effet
      var la = barre && collee(), haut = innerHeight * .4, long = false;
      capsule.classList.toggle('file', !barre && !collee());
      html.classList.toggle('cede', !barre && collee());
      textes.forEach(function (t) {
        var o = la && !!t.dessous; if (!o && !t.eteint) return;
        if (o && t.offsetHeight > haut) { if (!t.matches('.geant,h1')) long = true; o = false; }
        eteindre(t, o);
      });
      html.classList.toggle('epaisse', long);
    }
    detacher = function () { avancer(); regler(); }; // le défilement en cours d'abord : c'est lui qui dit si un titre arrive
    function mettre(o) { if (o !== barre) { barre = o; regler(); } }
    // La barre ne part pas si l'un de ses menus est ouvert, ou si le clavier est dessus
    function retenue() { return html.classList.contains('menu-ouvert') || (liste && liste.classList.contains('ouvert')) || (!html.classList.contains('doigt') && capsule.contains(d.activeElement)); }
    function reposer() {
      clearTimeout(repos); repos = setTimeout(function () {
        if (!barre) { if (!occupee()) mettre(true); return; }
        if (!textes.some(function (t) { return t.eteint && t.getBoundingClientRect().bottom > seuil; })) return;
        if (retenue() || (my >= 0 && my < seuil + 24)) reposer(); else { elan = 0; mettre(false); }
      }, barre ? (my < 0 ? 2400 : 1400) : 500);
    }
    function surveiller() {
      if (bande) { bande.disconnect(); abord.disconnect(); }
      seuil = Math.round(pose() + capsule.offsetHeight + 12);
      bande = guetter(function (es) {
        es.forEach(function (e) { e.target.dessous = e.isIntersecting && e.boundingClientRect.top < seuil + 1; });
        regler(); reposer();
      }, { rootMargin: '400px 0px ' + -Math.max(0, innerHeight - seuil) + 'px 0px' }); // et 400 px plus haut : en remontant, un texte est déjà éteint quand il entre dans l'écran
      abord = guetter(function (es) { es.forEach(function (e) { e.target.proche = e.isIntersecting; }); ceder(); }, { rootMargin: '0px 0px ' + -Math.max(0, innerHeight - seuil - 260) + 'px 0px' });
      textes.forEach(function (t) { t.suivi = t.dessous = t.proche = false; }); textes = []; relever();
    }
    function ceder() { if (barre && elan > 3 && attendue() && !retenue()) mettre(false); }
    function avancer() {
      var y = Math.max(0, scrollY), pas = y - avant, fond = html.scrollHeight - innerHeight; avant = y; if (!pas) return;
      if (sale && Date.now() - releve > 400) relever();
      if ((pas > 0) !== (elan > 0)) elan = vitesse = 0; elan += pas;
      var t = performance.now(); vitesse = Math.max(pas / Math.min(34, Math.max(8, t - quand)), vitesse * .6); quand = t; // après une pause, le premier pas compte pour deux images
      // Le rebond de Safari en bas de page n'est pas une remontée
      if (y < 4 || (elan < -10 && y < fond - 3)) mettre(true);
      else ceder();
      reposer();
    }
    addEventListener('scroll', avancer, { passive: true });
    // La souris s'approche du haut : la barre revient
    var mx = -1, my = -1;
    addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || (e.clientX === mx && e.clientY === my)) return; mx = e.clientX; my = e.clientY; if (!barre && my < seuil) { elan = 0; mettre(true); reposer(); } }, { passive: true });
    html.addEventListener('pointerleave', function () { my = -1; }); addEventListener('touchstart', function () { my = -1; }, { passive: true });
    // Chaque geste relance l'attente : la barre ne s'en va pas juste après la fermeture d'un menu
    addEventListener('pointerup', reposer);
    capsule.addEventListener('focusin', function () { if (!html.classList.contains('doigt')) mettre(true); });
    new MutationObserver(function (l) { if (l.some(function (m) { return Array.prototype.some.call(m.addedNodes, function (n) { return n.nodeName !== 'X-LUEUR'; }); })) sale = true; }).observe(d.body, { childList: true, subtree: true });
    new MutationObserver(regler).observe(capsule, { attributes: true, attributeFilter: ['class'] });
    addEventListener('beforeprint', function () { textes.forEach(function (t) { if (t.jeu) t.jeu.cancel(); t.eteint = false; }); });
    var attente; addEventListener('resize', function () { clearTimeout(attente); attente = setTimeout(surveiller, 160); });
    surveiller();
  })();

  /* Pied de page : rubriques repliées sur téléphone */
  var colonnes = d.querySelector('footer .colonnes');
  if (colonnes) {
    colonnes.classList.add('pliable');
    tous('h2 button', colonnes).forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', function () { var o = d.getElementById(b.getAttribute('aria-controls')).classList.toggle('ouvert'); b.setAttribute('aria-expanded', o); }); });
  }
})();

/* ---- Le verre : il s'éclaire sous la souris et sous le doigt, gonfle quand on appuie, et ses bords courbent ce qui passe derrière ---- */
window.Matiere = (function () {
  var d = document, tenu = null, x0, y0, calme = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* Le reflet : une lumière se pose à l'endroit exact du pointeur, glisse avec lui, puis s'éteint sur place.
     Barre, boutons, plaques de verre et cartes. Une seule boucle d'images, arrêtée dès que plus rien ne bouge. */
  var VIFS = '.btn,.verre,.nav,.choix,.tuile,.case,.valeurs>*,.propositions button,.piste li,.gamme .vue,.shot', vifs = [], px = 0, py = 0, boucle = 0, temps = 0;
  function eclairable(e) { return !(e.disabled || (e.matches('.menu') && !e.matches('.plan,.ouvert')) || (e.matches('.capsule') && !e.matches('.collee')) || (e.matches('.capsule-liens') && !e.matches('.ouvert'))); }
  function eclairer(cible, x, y) {
    var voulus = [], e = cible && cible.closest && cible.closest(VIFS); px = x; py = y;
    for (; e; e = e.parentElement && e.parentElement.closest(VIFS)) if (eclairable(e)) voulus.push(e);
    // La surface touchée s'allume en plein, le verre qui la porte à moitié
    voulus.forEach(function (e, n) {
      var deja = vifs.filter(function (v) { return v.el === e; })[0]; if (deja) { deja.but = n ? .5 : 1; return; }
      var r = e.getBoundingClientRect(), i = null;
      if (!calme) { i = d.createElement('x-lueur'); i.setAttribute('aria-hidden', 'true'); e.append(i); }
      vifs.push({ el: e, i: i, x: x - r.left, y: y - r.top, l: 0, but: n ? .5 : 1 });
    });
    vifs.forEach(function (v) { if (voulus.indexOf(v.el) < 0) v.but = 0; });
    vifs.forEach(function (v) { v.el.classList.toggle('vif', !!v.but); });
    if (vifs.length && !boucle) { temps = performance.now(); boucle = requestAnimationFrame(image); }
  }
  function eteindre() { if (vifs.length) eclairer(null, px, py); }
  function image(t) {
    var k = Math.min(4, Math.max(.2, (t - temps) / 16.7)), encore = false, cadres = vifs.map(function (v) { return v.el.getBoundingClientRect(); }); temps = t; boucle = 0;
    vifs = vifs.filter(function (v, n) {
      var x = px - cadres[n].left, y = py - cadres[n].top;
      if (v.but) { v.x += (x - v.x) * (1 - Math.pow(.7, k)); v.y += (y - v.y) * (1 - Math.pow(.7, k)); }
      v.l += (v.but - v.l) * (1 - Math.pow(v.but ? .84 : .87, k));
      if (!v.but && (v.l < .012 || !v.i || !v.el.isConnected)) { if (v.i) v.i.remove(); return false; }
      if (v.i) {
        if (v.i.parentNode !== v.el) v.el.append(v.i);
        v.i.style.setProperty('--x', v.x.toFixed(1) + 'px'); v.i.style.setProperty('--y', v.y.toFixed(1) + 'px'); v.i.style.opacity = v.l.toFixed(3);
        if (!v.but || Math.abs(v.but - v.l) > .004 || Math.abs(x - v.x) + Math.abs(y - v.y) > .4) encore = true;
      }
      return true;
    });
    if (encore) boucle = requestAnimationFrame(image);
  }
  function dedans(e) { var r = e.getBoundingClientRect(); return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom; }

  // Le doigt est parti : ni reflet ni déformation ne restent
  function lacher() { if (!tenu) return; tenu.classList.remove('presse'); ['--dx', '--dy', '--sx', '--sy'].forEach(function (p) { tenu.style.removeProperty(p); }); tenu = null; }
  d.addEventListener('pointerdown', function (e) {
    eclairer(e.target, e.clientX, e.clientY);
    var b = e.target.closest && e.target.closest('.btn,.souple,.rond'); if (!b || b.disabled || calme) return;
    lacher(); tenu = b; x0 = e.clientX; y0 = e.clientY; b.classList.add('presse');
  }, { passive: true });
  addEventListener('pointermove', function (e) {
    if (tenu) {
      var dx = e.clientX - x0, dy = e.clientY - y0, n = Math.hypot(dx, dy) || 1, k = Math.min(9, n * .14) / n;
      tenu.style.setProperty('--dx', (dx * k).toFixed(1) + 'px'); tenu.style.setProperty('--dy', (dy * k).toFixed(1) + 'px');
      tenu.style.setProperty('--sx', (1.05 + Math.min(.06, Math.abs(dx) / 1100) - Math.min(.04, Math.abs(dy) / 1100)).toFixed(3)); tenu.style.setProperty('--sy', (1.05 + Math.min(.06, Math.abs(dy) / 1100) - Math.min(.04, Math.abs(dx) / 1100)).toFixed(3));
    }
    if (e.pointerType !== 'touch') eclairer(e.target, e.clientX, e.clientY);
    // Au doigt, la lumière ne vit que le temps du toucher, et seulement là où il s'est posé
    else if (vifs.length) { px = e.clientX; py = e.clientY; vifs.forEach(function (v) { if (v.but && !dedans(v.el)) { v.but = 0; v.el.classList.remove('vif'); } }); if (!boucle) { temps = performance.now(); boucle = requestAnimationFrame(image); } }
  }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { addEventListener(t, function (e) { lacher(); if (e.pointerType !== 'mouse') eteindre(); }); });
  d.documentElement.addEventListener('pointerleave', eteindre);
  addEventListener('scroll', function () { if (vifs.length && !vifs.every(function (v) { return dedans(v.el); })) eteindre(); }, { passive: true });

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

  /* Bords qui réfractent : un anneau net, courbé comme au bord d'une lentille, autour du centre flouté.
     Seuls les navigateurs Chromium savent courber l'arrière-plan d'un élément de page. Safari et Firefox ne passent pas par ici : ils gardent le flou et le reflet. */
  var defs, numero = 0, chromium = !!(navigator.userAgentData && navigator.userAgentData.brands || []).filter(function (b) { return b.brand === 'Chromium'; }).length;
  function courber(el, epaisseur, force) {
    if (!chromium) return;
    var n = ++numero, W = 0, H = 0;
    if (!defs) { defs = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true'); defs.style.position = 'absolute'; d.body.append(defs); }
    var place = d.createElementNS('http://www.w3.org/2000/svg', 'g'), bord = d.createElement('i'); defs.append(place);
    bord.className = 'bord'; bord.setAttribute('aria-hidden', 'true'); el.prepend(bord);
    function tracer() {
      var w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
      var r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), k = .5, c = d.createElement('canvas'), x, y, i = 0;
      c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); var t = c.getContext('2d'), im = t.createImageData(c.width, c.height), q = im.data, an = t.createImageData(c.width, c.height), z = an.data;
      for (y = 0; y < c.height; y++) for (x = 0; x < c.width; x++, i += 4) {
        var px = (x + .5) / k - w / 2, py = (y + .5) / k - h / 2, ax = Math.abs(px) - (w / 2 - r), ay = Math.abs(py) - (h / 2 - r), nx, ny, dist;
        if (ax > 0 && ay > 0) { var l = Math.hypot(ax, ay) || 1; dist = r - l; nx = ax / l; ny = ay / l; } else if (ax > ay) { dist = r - ax; nx = 1; ny = 0; } else { dist = r - ay; nx = 0; ny = 1; }
        var s = Math.max(0, 1 - Math.max(0, dist) / epaisseur), a = 1 - Math.sqrt(Math.max(0, 1 - s * s));
        q[i] = 128 - (px < 0 ? -nx : nx) * a * 127; q[i + 1] = 128 - (py < 0 ? -ny : ny) * a * 127; q[i + 2] = 128; q[i + 3] = 255; z[i + 3] = 255 * Math.min(1, s * s * 2.2);
      }
      t.putImageData(an, 0, 0); el.style.setProperty('--v-anneau', 'url(' + c.toDataURL() + ')');
      t.putImageData(im, 0, 0);
      place.innerHTML = '<filter id="lentille' + n + '" x="0" y="0" width="' + w + '" height="' + h + '" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="' + c.toDataURL() + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="' + force + '" xChannelSelector="R" yChannelSelector="G"/></filter>';
      el.style.setProperty('--v-lentille', 'url(#lentille' + n + ')'); el.classList.add('courbe');
    }
    var attente; new ResizeObserver(function () { clearTimeout(attente); attente = setTimeout(tracer, 60); }).observe(el);
  }
  var cap = d.getElementById('capsule'); if (cap) courber(cap, 17, 64);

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
  // Les deux derniers mots d'une phrase ne se séparent pas : aucun mot seul sur la dernière ligne
  function lier(t) {
    return String(t).replace(/ (?=[?!:;»])/g, '\u00a0').replace(/-(?=(?:t-)?(?:elles?|ils?|on|vous|moi|nous)(?![a-zà-ÿ]))/g, '-\u2060').replace(/([^ ] [^ ]+) ([^ ]{1,16})\s*$/, '$1\u00a0$2');
  }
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
  plan.forEach(function (p) { p.titre = lier(p.titre); p.texte = lier(p.texte); });
  function heureParis() {
    var p = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).split(':');
    return +p[0] + p[1] / 60;
  }
  function moment(h) { return plan.filter(function (x) { return x.h <= h; }).pop(); }
  function heureTexte(h) { var m = Math.floor(h * 60 + 1e-6); return Math.floor(m / 60) + ' h ' + deux(m % 60); }

  return { post: post, haptique: function () { post('haptic', 'light'); }, estDansAppli: estDansAppli, jourLocal: jourLocal, isoJour: isoJour, dateFr: dateFr, echapper: echapper, lier: lier, pluriel: pluriel, melanger: melanger, encre: encre,
    partager: partager, enregistrer: enregistrer, plan: plan, heureParis: heureParis, moment: moment, heureTexte: heureTexte };
})();

/* ---- Le dossier du visiteur : quelques compteurs, gardés uniquement dans ce navigateur ---- */
window.Dossier = (function () {
  var CLE = 'chacounette.dossier', d = {}, ecrit = false;
  try { d = JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) {}
  function garder() { try { localStorage.setItem(CLE, JSON.stringify(d)); ecrit = true; } catch (e) { ecrit = false; } }
  // Dossier effacé depuis une autre page : on repart de zéro, sans ressortir les anciennes notes
  function relire() { try { var t = localStorage.getItem(CLE); d = t ? JSON.parse(t) || d : ecrit ? {} : d; } catch (e) {} }
  // Retour en arrière après avoir tout effacé : la page que le navigateur avait gardée en mémoire est relue aussi
  addEventListener('pageshow', function (e) { try { if (e.persisted && ecrit && !localStorage.getItem(CLE)) location.reload(); } catch (x) {} });
  var api = {
    lire: function (n, defaut) { return d[n] === undefined ? defaut : d[n]; },
    relire: function (n, defaut) { relire(); return api.lire(n, defaut); },
    mettre: function (n, v) { relire(); d[n] = v; garder(); return v; },
    plus: function (n, q) { relire(); d[n] = (d[n] || 0) + (q === undefined ? 1 : q); garder(); return d[n]; },
    // Garde le meilleur résultat. Renvoie vrai si le record est battu.
    record: function (n, v, petit) { relire(); var a = d[n]; if (a !== undefined && (petit ? v >= a : v <= a)) return false; d[n] = v; garder(); return true; },
    tout: function () { return d; },
    effacer: function () { d = {}; ecrit = false; try { localStorage.removeItem(CLE); localStorage.removeItem('chacounette.record'); } catch (e) {} }
  };
  var jour = window.Outils.isoJour(), page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  if (!d.depuis) d.depuis = jour;
  if (d.dernier !== jour) { d.dernier = jour; d.jours = (d.jours || 0) + 1; }
  var h = new Date().getHours(); if (h < 5) d.nuit = (d.nuit || 0) + 1;
  d.pages = d.pages || {}; if (!document.body.dataset.perdu) d.pages[page] = (d.pages[page] || 0) + 1;
  try { var vieux = +localStorage.getItem('chacounette.record'); if (vieux && !(d.quiz >= vieux)) d.quiz = vieux; sessionStorage.removeItem('chacounette.poils'); } catch (e) {}
  garder();
  return api;
})();

/* ---- La locataire du pied de page ---- */
(function () {
  var b = document.querySelector('.pied-chat button'); if (!b) return;
  var o = b.parentNode.querySelector('output'), n = 0, t, mots = ['Chut.', 'Elle dort.', 'Toujours.', 'Vous insistez.', 'Elle fait semblant de ne pas vous entendre.', 'Revenez demain.'];
  b.addEventListener('click', function () {
    o.textContent = window.Outils.lier(mots[Math.min(n++, mots.length - 1)]); o.classList.add('vu'); window.Outils.haptique();
    clearTimeout(t); t = setTimeout(function () { o.classList.remove('vu'); }, 2600);
  });
})();
