/* Code commun à toutes les pages de chacounette.fr */

/* Défilement doux seulement une fois la page ouverte : un lien direct (widget, partage) arrive tout de suite au bon endroit */
addEventListener('load', function () { setTimeout(function () { document.documentElement.classList.add('doux'); }, 300); });

/* ---- Menu : volets sur grand écran, plein écran sur téléphone ---- */
(function () {
  var bouton = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  if (!bouton) return;
  var groupes = Array.prototype.slice.call(menu.querySelectorAll('.groupe')), grand = matchMedia('(min-width:861px)');
  var voile = document.createElement('div'); voile.className = 'voile'; document.body.append(voile);
  function ouvrir(g, o) { g.classList.toggle('ouvert', o); g.firstElementChild.setAttribute('aria-expanded', o); }
  function groupe(g) {
    groupes.forEach(function (x) { ouvrir(x, x === g && !x.classList.contains('ouvert')); });
    voile.classList.toggle('ouvert', grand.matches && groupes.some(function (x) { return x.classList.contains('ouvert'); }));
  }
  function plein(o) {
    menu.classList.toggle('ouvert', o); bouton.setAttribute('aria-expanded', o);
    bouton.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu');
    document.documentElement.style.overflow = o ? 'hidden' : '';
    if (o) groupes.forEach(function (g) { ouvrir(g, g.classList.contains('ici')); });
  }
  groupes.forEach(function (g) { g.firstElementChild.addEventListener('click', function () { groupe(g); }); });
  bouton.addEventListener('click', function () { plein(!menu.classList.contains('ouvert')); });
  voile.addEventListener('click', function () { groupe(null); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) { plein(false); groupe(null); } });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var g = menu.querySelector('.groupe.ouvert');
    if (grand.matches) { if (g) { groupe(null); g.firstElementChild.focus(); } } else if (menu.classList.contains('ouvert')) { plein(false); bouton.focus(); }
  });
  document.addEventListener('focusin', function (e) { if (grand.matches && !e.target.closest('.nav')) groupe(null); });
  grand.addEventListener('change', function () { plein(false); groupe(null); });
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

  return { post: post, haptique: function () { post('haptic', 'light'); }, estDansAppli: estDansAppli, jourLocal: jourLocal, isoJour: isoJour, dateFr: dateFr, echapper: echapper, pluriel: pluriel, melanger: melanger,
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
    bouton = document.createElement('button'); bouton.id = 'rouleau'; bouton.type = 'button';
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
