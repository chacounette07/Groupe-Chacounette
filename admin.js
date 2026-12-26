/* Administration de chacounette.fr : écrit donnees.js et les photos dans le dépôt GitHub du site.
   La clé d'accès reste en mémoire, elle n'est jamais enregistrée par cette page. */
(function () {
  'use strict';
  // Interdit d'afficher cette page à l'intérieur d'un autre site
  if (window.top !== window.self) { document.body.textContent = ''; return; }

  // Le contenu est préparé sur la branche par défaut (main). Le site public est la branche ci-dessous :
  // elle reçoit soit une copie du vrai site, soit la page d'attente (maintenance.html).
  var BRANCHE_PUBLIEE = 'Maintenance';
  var FICHIERS_ATTENTE = ['admin.html', 'admin.js', 'IMG_0358.jpeg', 'favicon.png', 'icone.png', '.nojekyll'];
  var API = 'https://api.github.com';
  var VERROU_MS = 30 * 60 * 1000;
  var $ = function (id) { return document.getElementById(id); };
  var cle = null, depot = '', branche = '', dossier = '', entete = '', shaDonnees = '';
  var data = null;           // contenu en cours de modification
  var changements = [];      // résumé des modifications non publiées
  var nouvelles = {};        // fichier -> { grande: Blob, petite: Blob, url }
  var site = null;           // { ouvert, aJour } : ce que voient les visiteurs
  var onglet = 'journal', edition = null, occupe = false, minuteur = null;

  // ---------- Petits outils ----------
  function el(nom, props) {
    var n = document.createElement(nom);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'clic') n.addEventListener('click', props[k]);
      else if (k in n) n[k] = props[k];
      else n.setAttribute(k, props[k]);
    });
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) n.append(arguments[i]);
    return n;
  }
  function dire(texte, erreur) {
    var m = $('message');
    m.hidden = !texte; m.textContent = texte || ''; m.className = 'msg' + (erreur ? ' ko' : '');
    if (texte) m.scrollIntoView({ block: 'nearest' });
  }
  function enB64(octets) {
    var s = '', pas = 0x8000;
    for (var i = 0; i < octets.length; i += pas) s += String.fromCharCode.apply(null, octets.subarray(i, i + pas));
    return btoa(s);
  }
  function deB64(b64) {
    var s = atob(b64.replace(/\s/g, '')), o = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
    return new TextDecoder().decode(o);
  }
  function aujourdhui() {
    var d = new Date(), z = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  function dateFr(iso) {
    var p = iso.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  // ---------- GitHub ----------
  async function api(chemin, corps, methode) {
    var r;
    try {
      r = await fetch(API + '/repos/' + depot + chemin, {
        method: methode || (corps ? 'POST' : 'GET'),
        headers: Object.assign({ Authorization: 'Bearer ' + cle, Accept: 'application/vnd.github+json' },
          corps ? { 'Content-Type': 'application/json' } : {}),
        body: corps ? JSON.stringify(corps) : undefined,
        cache: 'no-store', credentials: 'omit'
      });
    } catch (e) { throw new Error('Impossible de joindre GitHub. Vérifie ta connexion Internet.'); }
    if (r.ok) return r.json();
    var e = new Error({
      401: 'Clé refusée : elle est fausse ou expirée.',
      403: 'GitHub refuse l’action. La clé doit avoir la permission « Contents » en « Read and write ».',
      404: 'Introuvable. Vérifie le nom du dépôt et que la clé y donne accès.',
      409: 'GitHub signale un conflit. Réessaie dans une minute.',
      422: 'Le site a changé pendant la publication. Réessaie.',
      429: 'Trop de demandes à GitHub. Réessaie dans quelques minutes.'
    }[r.status] || 'Erreur GitHub ' + r.status + '. Réessaie plus tard.');
    e.code = r.status;
    throw e;
  }
  async function tete(nom, racine) {
    var ref = await api('/git/ref/heads/' + (nom || branche).split('/').map(encodeURIComponent).join('/'));
    var commit = await api('/git/commits/' + ref.object.sha);
    var arbre = await api('/git/trees/' + commit.tree.sha + (racine ? '' : '?recursive=1'));
    return { commit: ref.object.sha, arbre: commit.tree.sha, fichiers: arbre.tree };
  }
  function trouver(fichiers, chemin) {
    return fichiers.find(function (f) { return f.type === 'blob' && f.path === chemin; });
  }
  function lire(texte) {
    var debut = texte.indexOf('window.CHACOUNETTE'), egal = texte.indexOf('=', debut), d;
    try {
      if (debut < 0) throw 0;
      d = JSON.parse(texte.slice(egal + 1).trim().replace(/;$/, ''));
    } catch (e) { throw new Error('Le fichier donnees.js du site n’a pas le bon format. Installe celui livré avec cette page.'); }
    if (!['photos', 'journal', 'quiz'].every(function (k) { return Array.isArray(d[k]); })) throw new Error('Le fichier donnees.js est incomplet.');
    return { entete: texte.slice(0, debut), data: d };
  }
  function ecrire() {
    return entete + 'window.CHACOUNETTE = ' +
      JSON.stringify(data, null, 2).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + ';\n';
  }
  async function charger() {
    branche = (await api('')).default_branch;
    var t = await tete();
    var f = trouver(t.fichiers, 'donnees.js') || trouver(t.fichiers, 'docs/donnees.js');
    if (!f) throw new Error('Pas de fichier donnees.js dans ce dépôt. Vérifie que c’est bien celui du site.');
    dossier = f.path.replace('donnees.js', '');
    var lu = lire(deB64((await api('/git/blobs/' + f.sha)).content));
    entete = lu.entete; data = lu.data; shaDonnees = f.sha;
    changements = []; edition = null;
    Object.keys(nouvelles).forEach(function (k) { if (!nouvelles[k].publiee) delete nouvelles[k]; });
    await lireEtat();
  }

  // ---------- Site ouvert ou page d'attente ----------
  function parNom(fichiers) {
    var o = {};
    fichiers.forEach(function (f) { o[f.path] = f; });
    return o;
  }
  // Liste des fichiers que la branche publiée doit contenir
  function voulu(source, publie, ouvert) {
    var s = parNom(source.fichiers), p = parNom(publie.fichiers), liste = [];
    ['index.html', 'maintenance.html', 'admin.html', 'admin.js', 'donnees.js'].forEach(function (n) {
      if (!s[n]) throw new Error('Il manque ' + n + ' dans la branche ' + branche + '. Rien n’a été changé.');
    });
    // Sans CNAME, chacounette.fr ne mènerait plus au site
    var domaine = p.CNAME || s.CNAME;
    if (!domaine) throw new Error('Il manque le fichier CNAME (adresse du site). Rien n’a été changé.');
    function garder(f, nom) { liste.push({ path: nom || f.path, mode: f.mode, type: f.type, sha: f.sha }); }
    if (ouvert) {
      source.fichiers.forEach(function (f) {
        if (['.github', 'CNAME', 'maintenance.html'].indexOf(f.path) < 0) garder(f);
      });
    } else {
      garder(s['maintenance.html'], 'index.html');
      garder(s['maintenance.html'], '404.html');
      FICHIERS_ATTENTE.forEach(function (n) { if (s[n]) garder(s[n]); });
    }
    garder(domaine, 'CNAME');
    return liste;
  }
  function identique(liste, publie) {
    var p = parNom(publie.fichiers);
    return liste.length === publie.fichiers.length && liste.every(function (f) { return p[f.path] && p[f.path].sha === f.sha; });
  }
  async function lireEtat() {
    site = null;
    if (dossier || branche === BRANCHE_PUBLIEE) return;
    var source = await tete(branche, true), publie;
    try { publie = await tete(BRANCHE_PUBLIEE, true); } catch (e) { if (e.code === 404) return; throw e; }
    // Le vrai site contient donnees.js, la page d'attente non
    var ouvert = publie.fichiers.some(function (f) { return f.path === 'donnees.js'; });
    try { site = { ouvert: ouvert, aJour: identique(voulu(source, publie, ouvert), publie) }; }
    catch (e) { site = { ouvert: ouvert, aJour: true, probleme: e.message }; }
  }
  async function mettreEnLigne(ouvert) {
    var source = await tete(branche, true), publie = await tete(BRANCHE_PUBLIEE, true);
    var liste = voulu(source, publie, ouvert);
    if (!identique(liste, publie)) {
      var arbre = await api('/git/trees', { tree: liste });
      var commit = await api('/git/commits', {
        message: 'Administration : ' + (ouvert ? 'site en ligne' : 'page d’attente') + ' (' + branche + ' ' + source.commit.slice(0, 7) + ')',
        tree: arbre.sha, parents: [publie.commit]
      });
      await api('/git/refs/heads/' + encodeURIComponent(BRANCHE_PUBLIEE), { sha: commit.sha, force: false }, 'PATCH');
    }
    site = { ouvert: ouvert, aJour: true };
  }

  async function publier() {
    var t = await tete();
    var f = trouver(t.fichiers, dossier + 'donnees.js');
    if (!f || f.sha !== shaDonnees) {
      throw new Error('Le contenu a été modifié ailleurs depuis ta connexion. Rien n’a été écrasé. Copie tes textes, touche « Tout annuler », puis refais tes changements.');
    }
    var entrees = [];
    async function ajouter(chemin, octets) {
      var b = await api('/git/blobs', { content: enB64(octets), encoding: 'base64' });
      entrees.push({ path: dossier + chemin, mode: '100644', type: 'blob', sha: b.sha });
      return b.sha;
    }
    var aEnvoyer = data.photos.map(function (p) { return p.file; })
      .filter(function (n) { return nouvelles[n] && !nouvelles[n].publiee; });
    for (var i = 0; i < aEnvoyer.length; i++) {
      var n = nouvelles[aEnvoyer[i]];
      await ajouter(aEnvoyer[i], new Uint8Array(await n.grande.arrayBuffer()));
      await ajouter('vignettes/' + aEnvoyer[i], new Uint8Array(await n.petite.arrayBuffer()));
    }
    var sha = await ajouter('donnees.js', new TextEncoder().encode(ecrire()));
    var arbre = await api('/git/trees', { base_tree: t.arbre, tree: entrees });
    var titre = changements.length === 1 ? changements[0] : changements.length + ' changements';
    var commit = await api('/git/commits', {
      message: 'Administration : ' + titre + (changements.length > 1 ? '\n\n- ' + changements.join('\n- ') : ''),
      tree: arbre.sha, parents: [t.commit]
    });
    // force: false => GitHub refuse si quelqu'un a publié entre-temps
    await api('/git/refs/heads/' + branche.split('/').map(encodeURIComponent).join('/'), { sha: commit.sha, force: false }, 'PATCH');
    shaDonnees = sha; changements = [];
    aEnvoyer.forEach(function (k) { nouvelles[k].publiee = true; });
  }

  // ---------- Photos ----------
  function reduire(image, max, qualite) {
    var k = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
    var c = document.createElement('canvas');
    c.width = Math.round(image.naturalWidth * k); c.height = Math.round(image.naturalHeight * k);
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(image, 0, 0, c.width, c.height);
    return new Promise(function (ok, non) {
      c.toBlob(function (b) { b ? ok({ blob: b, l: c.width, h: c.height }) : non(new Error('Photo illisible.')); }, 'image/jpeg', qualite);
    });
  }
  // Redessiner la photo retire aussi ses informations cachées (lieu, appareil…)
  async function preparer(fichier) {
    var url = URL.createObjectURL(fichier), image = new Image();
    try {
      image.src = url;
      try { await image.decode(); } catch (e) { throw new Error('Cette photo ne peut pas être lue. Essaie en JPEG ou en PNG.'); }
      var g = await reduire(image, 2000, 0.85), p = await reduire(image, 1200, 0.78);
      return { grande: g.blob, petite: p.blob, l: p.l, h: p.h, url: URL.createObjectURL(p.blob) };
    } finally { URL.revokeObjectURL(url); }
  }
  function source(p) { return nouvelles[p.file] ? nouvelles[p.file].url : 'vignettes/' + p.file; }

  // Page d'attente affichée : les vignettes ne sont pas en ligne, on les lit dans le dépôt (public)
  function secours(ev) {
    var i = ev.target, f = i.src.split('/').pop();
    if (i.src.indexOf('https://raw.githubusercontent.com/') && i.src.indexOf('blob:')) i.src = 'https://raw.githubusercontent.com/' + depot + '/' + branche + '/' + dossier + 'vignettes/' + f;
  }

  // ---------- Écrans ----------
  function champ(titre, saisie, aide) { return el('label', {}, titre, aide && el('span', { className: 'aide', textContent: aide }), saisie); }
  function noter(texte) { changements.push(texte); edition = null; dire(''); afficher(); }

  var ecrans = {
    journal: {
      titre: 'Journal', ajout: 'Nouvelle entrée',
      liste: function () {
        return data.journal.map(function (e, i) { return { e: e, i: i }; })
          .sort(function (a, b) { return a.e.date < b.e.date ? 1 : a.e.date > b.e.date ? -1 : a.i - b.i; });
      },
      ligne: function (e) {
        var bloc = el('div', {}, el('span', { className: 'aide', textContent: dateFr(e.date) }), el('h3', { textContent: e.titre }), el('p', { className: 'muted', textContent: e.texte }));
        return e.photo ? [el('img', { onerror: secours, src: source({ file: e.photo }), alt: '', loading: 'lazy' }), bloc] : [bloc];
      },
      nom: function (e) { return e.titre; },
      form: function (e) {
        var d = el('input', { type: 'date', required: true, value: e ? e.date : aujourdhui() });
        var t = el('input', { required: true, maxLength: 120, value: e ? e.titre : '' });
        var x = el('textarea', { required: true, maxLength: 3000, value: e ? e.texte : '' });
        // Photo facultative, choisie parmi celles de la galerie
        var p = el('select', {}, el('option', { value: '', textContent: 'Aucune' })), vue = el('img', { className: 'apercu', alt: 'Aperçu', onerror: secours });
        data.photos.forEach(function (q) { p.append(el('option', { value: q.file, textContent: q.caption })); });
        if (e && e.photo && !data.photos.some(function (q) { return q.file === e.photo; })) p.append(el('option', { value: e.photo, textContent: 'Photo actuelle' }));
        p.value = e && e.photo || '';
        function montrer() { vue.hidden = !p.value; if (p.value) vue.src = source({ file: p.value }); }
        p.addEventListener('change', montrer); montrer();
        return { champs: [champ('Date', d), champ('Titre', t), champ('Texte', x), champ('Photo', p, 'Facultative. Pour en utiliser une nouvelle, ajoute-la d’abord dans l’onglet Photos.'), vue],
          lire: function () {
            if (!t.value.trim() || !x.value.trim()) throw new Error('Le titre et le texte sont obligatoires.');
            var n = { date: d.value, titre: t.value.trim(), texte: x.value.trim() };
            if (p.value) n.photo = p.value;
            return n;
          } };
      }
    },
    photos: {
      titre: 'Photos', ajout: 'Ajouter une photo',
      aide: 'Ces photos servent à la galerie et à la photo du jour. Une photo retirée disparaît du site, mais son fichier reste dans le dépôt GitHub.',
      liste: function () { return data.photos.map(function (e, i) { return { e: e, i: i }; }); },
      ligne: function (p) { return [el('img', { onerror: secours, src: source(p), alt: '', loading: 'lazy' }), el('div', {}, el('h3', { textContent: p.caption }), el('p', { className: 'aide', textContent: p.alt || '' }))]; },
      nom: function (p) { return p.caption; },
      form: function (p) {
        var prete = null, attente = null;
        var pos = /^\d+% (\d+)%$/.exec(p && p.pos || '');
        var x = p && p.pos ? p.pos.split(' ')[0] : '50%';
        var vue = el('img', { className: 'apercu', alt: 'Aperçu', hidden: !p, onerror: secours });
        if (p) vue.src = source(p);
        var f = el('input', { type: 'file', accept: 'image/*' });
        var c = el('input', { required: true, maxLength: 120, value: p ? p.caption : '' });
        var a = el('input', { required: true, maxLength: 250, value: p ? p.alt || '' : '' });
        var r = el('input', { type: 'range', min: 0, max: 100 });
        r.value = pos ? pos[1] : 50;
        function cadrer() { vue.style.objectPosition = x + ' ' + r.value + '%'; }
        r.addEventListener('input', cadrer); cadrer();
        f.addEventListener('change', function () {
          prete = null;
          if (!f.files[0]) return;
          var choisi = f.files[0];
          attente = preparer(choisi).then(function (n) {
            if (f.files[0] !== choisi) return;
            prete = n; vue.src = n.url; vue.hidden = false; dire('');
          });
          attente.catch(function (e) { dire(e.message, true); });
        });
        return { champs: [!p && champ('Photo', f, 'Elle est allégée, et sa position GPS est retirée.'), vue, champ('Cadrage de la photo du jour', r),
          champ('Légende', c), champ('Description', a, 'Pour les personnes qui ne voient pas la photo.')],
          lire: async function () {
            if (attente) await attente;
            if (!p && !prete) throw new Error('Choisis d’abord une photo.');
            if (!c.value.trim() || !a.value.trim()) throw new Error('La légende et la description sont obligatoires.');
            var n = Object.assign({}, p, { caption: c.value.trim(), alt: a.value.trim(), pos: x + ' ' + r.value + '%' });
            if (!p) {
              n = Object.assign({ file: 'photo-' + aujourdhui() + '-' + Date.now().toString(36) + '.jpeg' }, n, { largeur: prete.l, hauteur: prete.h });
              nouvelles[n.file] = prete;
            }
            return n;
          } };
      }
    },
    quiz: {
      titre: 'Quiz', ajout: 'Nouvelle question',
      liste: function () { return data.quiz.map(function (e, i) { return { e: e, i: i }; }); },
      ligne: function (q) { return [el('div', {}, el('h3', { textContent: q.question }), el('p', { className: 'muted', textContent: 'Réponse : ' + q.options[q.reponse] }))]; },
      nom: function (q) { return q.question; },
      form: function (q) {
        var question = el('input', { required: true, maxLength: 200, value: q ? q.question : '' });
        var expl = el('input', { required: true, maxLength: 300, value: q ? q.explication : '' });
        var nb = Math.max(4, q ? q.options.length : 0), radios = [], textes = [], bloc = el('div', { className: 'champ', role: 'group', 'aria-label': 'Réponses' }, 'Réponses', el('span', { className: 'aide', textContent: 'Coche la bonne. Il en faut au moins deux.' }));
        for (var i = 0; i < nb; i++) {
          radios.push(el('input', { type: 'radio', name: 'bonne', checked: q ? q.reponse === i : i === 0, 'aria-label': 'La réponse ' + (i + 1) + ' est la bonne' }));
          textes.push(el('input', { maxLength: 120, value: q && q.options[i] || '', 'aria-label': 'Réponse ' + (i + 1) }));
          bloc.append(el('div', { className: 'rep' }, radios[i], textes[i]));
        }
        return { champs: [champ('Question', question), bloc, champ('Explication', expl, 'Affichée après la réponse.')],
          lire: function () {
            var options = [], bonne = -1;
            textes.forEach(function (t, i) {
              var v = t.value.trim();
              if (!v) return;
              if (radios[i].checked) bonne = options.length;
              options.push(v);
            });
            if (options.length < 2) throw new Error('Il faut au moins deux réponses.');
            if (bonne < 0) throw new Error('La bonne réponse cochée est vide.');
            if (!question.value.trim() || !expl.value.trim()) throw new Error('La question et l’explication sont obligatoires.');
            return { question: question.value.trim(), options: options, reponse: bonne, explication: expl.value.trim() };
          } };
      }
    }
  };

  function formulaire(ecran, index) {
    var ancien = index >= 0 ? data[onglet][index] : null, f = ecran.form(ancien);
    var ok = el('button', { className: 'btn', type: 'submit', textContent: 'Valider' });
    var form = el('form', { className: 'carte' }, el('h2', { textContent: ancien ? 'Modifier' : ecran.ajout }));
    f.champs.forEach(function (c) { if (c) form.append(c); });
    form.append(el('div', { className: 'row' }, ok, el('button', { className: 'txt', type: 'button', textContent: 'Annuler', clic: function () { edition = null; dire(''); afficher(); } })));
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      if (ok.disabled) return;
      ok.disabled = true;
      try {
        var n = await f.lire();
        if (!form.isConnected) return;
        if (ancien) data[onglet][index] = n; else if (onglet === 'quiz') data.quiz.push(n); else data[onglet].unshift(n);
        noter(ecran.titre + ', ' + (ancien ? 'modification' : 'ajout') + ' : ' + ecran.nom(n));
      } catch (e) { dire(e.message, true); ok.disabled = false; }
    });
    return form;
  }

  // Un premier appui demande confirmation, le second agit
  function confirmer(b, question, action) {
    if (b.dataset.sur) { b.textContent = b.dataset.sur; delete b.dataset.sur; action(); return; }
    b.dataset.sur = b.textContent; b.textContent = question;
    setTimeout(function () { if (b.dataset.sur) { b.textContent = b.dataset.sur; delete b.dataset.sur; } }, 4000);
  }
  function afficherSite() {
    var z = $('site'), actions = el('div', { className: 'row' });
    z.textContent = ''; z.hidden = !site;
    if (!site) return;
    function changer(ouvert, fini) {
      return async function () {
        await mettreEnLigne(ouvert); afficher();
        dire(fini + ' Le changement est visible en quelques minutes (parfois 10, à cause du cache).');
      };
    }
    function libre() {
      if (!changements.length && edition === null) return true;
      dire('Publie ou annule d’abord tes changements en cours.', true); return false;
    }
    if (!site.probleme) {
      if (site.ouvert && !site.aJour) actions.append(el('button', { className: 'btn', type: 'button', textContent: 'Mettre le site à jour', clic: function (ev) {
        if (libre()) pendant(ev.currentTarget, 'Mise à jour…', changer(true, 'Site mis à jour.'));
      } }));
      actions.append(el('button', { id: 'basculer', className: site.ouvert ? 'btn line' : 'btn', type: 'button', textContent: site.ouvert ? 'Afficher la page d’attente' : 'Ouvrir le site', clic: function (ev) {
        var b = ev.currentTarget, ouvrir = !site.ouvert;
        if (libre()) confirmer(b, ouvrir ? 'Confirmer l’ouverture' : 'Confirmer la page d’attente', function () {
          pendant(b, 'En cours…', changer(ouvrir, ouvrir ? 'Le site est ouvert.' : 'La page d’attente est affichée.'));
        });
      } }));
    }
    z.append(el('h2', { textContent: site.ouvert ? 'Le site est ouvert' : 'Page d’attente affichée' }),
      el('p', { className: 'aide', textContent: site.probleme || (!site.ouvert ? 'Les visiteurs voient « Modifications en cours ». Ce que tu publies est gardé pour l’ouverture.' :
        site.aJour ? 'Les visiteurs voient le site complet.' : 'Des changements enregistrés ne sont pas encore visibles.') }), actions);
  }

  function afficher() {
    var ecran = ecrans[onglet], zone = $('zone');
    $('connexion').hidden = !!cle; $('bureau').hidden = !cle; $('sortir').hidden = !cle;
    document.querySelectorAll('[data-onglet]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.onglet === onglet); });
    $('barre').hidden = !cle || !changements.length;
    $('etat').textContent = changements.length + (changements.length > 1 ? ' changements non publiés' : ' changement non publié');
    zone.textContent = '';
    if (!cle || !data) return;
    afficherSite();
    if (edition !== null) { zone.append(formulaire(ecran, edition)); return; }
    zone.append(el('div', { className: 'tete' }, el('h2', { textContent: ecran.titre }), el('button', { className: 'btn', type: 'button', textContent: ecran.ajout, clic: function () { edition = -1; afficher(); } })));
    if (ecran.aide) zone.append(el('p', { className: 'aide', textContent: ecran.aide }));
    ecran.liste().forEach(function (o) {
      var item = el('article', { className: 'item' });
      ecran.ligne(o.e).forEach(function (n) { item.append(n); });
      item.lastChild.append(el('div', { className: 'row' },
        el('button', { className: 'txt', type: 'button', textContent: 'Modifier', 'aria-label': 'Modifier : ' + ecran.nom(o.e), clic: function () { edition = o.i; afficher(); scrollTo(0, 0); } }),
        el('button', { className: 'txt ko', type: 'button', textContent: 'Retirer', 'aria-label': 'Retirer : ' + ecran.nom(o.e), clic: function () {
          if (onglet !== 'journal' && data[onglet].length === 1) { dire('Garde au moins un élément ici.', true); return; }
          data[onglet].splice(o.i, 1);
          noter(ecran.titre + ', retrait : ' + ecran.nom(o.e));
        } })));
      zone.append(item);
    });
  }

  // ---------- Actions ----------
  async function pendant(bouton, texte, action) {
    if (occupe) return;
    occupe = true;
    var avant = bouton.textContent;
    bouton.disabled = true; bouton.textContent = texte;
    document.querySelectorAll('#bureau, #barre').forEach(function (n) { n.inert = true; });
    try { await action(); } catch (e) { dire(e.message || 'Erreur inattendue.', true); }
    document.querySelectorAll('#bureau, #barre').forEach(function (n) { n.inert = false; });
    bouton.disabled = false; bouton.textContent = avant; occupe = false;
  }
  function verrouiller(texte) { cle = null; $('cle').value = ''; afficher(); dire(texte); }
  function activite() {
    clearTimeout(minuteur);
    if (cle) minuteur = setTimeout(function () {
      if (occupe) { activite(); return; }
      verrouiller('Session fermée après 30 minutes sans activité.' + (changements.length ? ' Reconnecte-toi sans recharger la page pour retrouver tes changements.' : ''));
    }, VERROU_MS);
  }

  $('form-connexion').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var d = $('depot').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''), k = $('cle').value.trim();
    if (!/^[\w-]+\/[\w.-]+$/.test(d)) return dire('Écris le dépôt sous la forme compte/nom-du-depot.', true);
    if (!/^github_pat_\w+$/.test(k)) return dire('Il faut une clé limitée à un seul dépôt : elle commence par github_pat_.', true);
    pendant(ev.submitter || ev.target.querySelector('button'), 'Connexion…', async function () {
      var garder = changements.length && d === depot;
      depot = d; cle = k;
      try {
        if (garder) await api(''); else { data = null; await charger(); }
        // Vérifie tout de suite le droit d'écriture (ce fragment n'apparaît nulle part sur le site)
        await api('/git/blobs', { content: 'test', encoding: 'utf-8' });
      } catch (e) { cle = null; throw e; }
      $('cle').value = '';
      dire(''); afficher(); activite();
    });
  });
  $('publier').addEventListener('click', function (ev) {
    if (edition !== null) return dire('Valide ou annule d’abord le formulaire ouvert.', true);
    pendant(ev.currentTarget, 'Publication…', async function () {
      await publier();
      var suite = 'Le site se met à jour en quelques minutes (parfois 10, à cause du cache).';
      if (site && !site.ouvert) suite = 'Ce sera visible à l’ouverture du site.';
      if (site && site.ouvert) {
        try { await mettreEnLigne(true); }
        catch (e) {
          site.aJour = false; afficher();
          throw new Error('Tes changements sont enregistrés, mais pas encore visibles. Touche « Mettre le site à jour ». ' + e.message);
        }
      }
      afficher();
      dire('Publié. ' + suite);
    });
  });
  $('annuler').addEventListener('click', function (ev) {
    var b = ev.currentTarget;
    confirmer(b, 'Confirmer l’annulation', function () {
      pendant(b, 'Annulation…', async function () { await charger(); afficher(); dire('Changements annulés.'); });
    });
  });
  $('sortir').addEventListener('click', function () {
    if (occupe) return;
    verrouiller('Tu es déconnecté.' + (changements.length ? ' Tes changements ne sont pas publiés : reconnecte-toi sans recharger la page pour les retrouver.' : ''));
  });
  document.querySelectorAll('[data-onglet]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (edition !== null) return dire('Valide ou annule d’abord le formulaire ouvert.', true);
      onglet = b.dataset.onglet; dire(''); afficher();
    });
  });
  ['pointerdown', 'keydown'].forEach(function (n) { document.addEventListener(n, activite, { passive: true }); });
  window.addEventListener('beforeunload', function (e) { if (changements.length || edition !== null) { e.preventDefault(); e.returnValue = ''; } });
})();
