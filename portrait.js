/* Portrait vivant de Chacounette.
   La photo est posée sur une grille qu'on déforme (WebGL) : paupières, regard, oreilles, souffle, poil sous le doigt.
   Sans WebGL, la photo reste simplement fixe.
   Utilisation : var p = Portrait(boite) ; p.caresse(), p.cligner(), p.fermer(0..1), p.surprise(), p.oreille(0|1)
   Toutes les coordonnées ci-dessous sont celles de la photo d'origine (3024 x 4032). */
window.Portrait = function (boite, reglages) {
  'use strict';
  reglages = reglages || {};
  var image = boite.querySelector('img');
  var CADRES = { large: [0, 420, 3024, 2100], petit: [420, 150, 2400, 2800] };
  // Bord de l'iris contre la paupière du haut, puis du bas, d'un coin à l'autre de l'œil
  var YEUX = [
    { haut: [1028, 1392, 1040, 1335, 1060, 1303, 1090, 1282, 1125, 1268, 1160, 1260, 1200, 1257, 1240, 1258, 1280, 1268, 1320, 1282, 1360, 1303, 1395, 1331, 1422, 1365, 1438, 1400, 1446, 1440],
      bas: [1028, 1392, 1045, 1425, 1075, 1462, 1110, 1500, 1150, 1535, 1190, 1563, 1230, 1583, 1270, 1593, 1310, 1594, 1345, 1586, 1380, 1566, 1410, 1535, 1432, 1498, 1443, 1465, 1446, 1440],
      iris: [1000, 1220, 480, 410], irisUV: [0, 0, 384, 328], pupille: [1120, 1170, 230, 360], pupUV: [664, 0, 184, 288], centre: [1236, 1372], ech: 1 },
    { haut: [2041, 1505, 2050, 1470, 2068, 1437, 2095, 1405, 2125, 1375, 2155, 1350, 2185, 1328, 2215, 1310, 2245, 1297, 2275, 1291, 2297, 1300, 2310, 1328, 2318, 1365, 2321, 1405],
      bas: [2041, 1505, 2055, 1540, 2078, 1564, 2110, 1580, 2145, 1588, 2180, 1587, 2210, 1580, 2240, 1565, 2268, 1545, 2290, 1520, 2305, 1490, 2315, 1450, 2320, 1425, 2321, 1405],
      iris: [2010, 1260, 340, 360], irisUV: [388, 0, 272, 288], pupille: [2090, 1230, 180, 310], pupUV: [852, 0, 144, 248], centre: [2180, 1400], ech: .8 }];
  var PLANCHE = [1000, 328];
  var calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var api = { actif: false, ferme: 0, sommeil: 0 };
  ['caresse', 'apaiser', 'cligner', 'fermer', 'surprise', 'oreille', 'regarder', 'reveil'].forEach(function (n) { api[n] = function () {}; });

  var toile = document.createElement('canvas');
  toile.setAttribute('aria-hidden', 'true');
  var gl = toile.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!gl) return api;

  var planche = new Image();
  planche.src = 'portrait-yeux.webp';
  Promise.all([image.decode ? image.decode() : Promise.resolve(), planche.decode()]).then(demarrer).catch(function () {});

  function demarrer() {
    var SOMMET = 'attribute vec2 p;attribute vec2 uv;attribute vec2 d;uniform vec4 ecran,main1,vue,piv;uniform vec4 bouge;uniform vec4 cadre;varying vec2 t;varying float a;' +
      'float g(vec2 v,float r){return exp(-dot(v,v)/(2.*r*r));}' +
      'void main(){vec2 q=p;vec2 b=min(q-cadre.xy,cadre.xy+cadre.zw-q);float bord=smoothstep(0.,160.,min(b.x,b.y));vec2 m=vec2(0.);' +
      'm+=main1.zw*g(q-main1.xy,240.);' +
      'm+=vue.xy*(18.*g(q-vec2(1900.,2000.),620.)-5.*g(q-vec2(1500.,500.),700.));' +
      'm+=vec2(-1.,.35)*bouge.x*smoothstep(900.,120.,q.y)*g(vec2(q.x-420.,0.),330.);' +
      'm+=vec2(.8,.6)*bouge.y*g(q-vec2(2430.,470.),210.);' +
      'm.y+=bouge.z*(4.+7.*smoothstep(1500.,3000.,q.y));' +
      'q=piv.xy+(q-piv.xy)*piv.zw+m*bord+vec2(0.,d.x*bouge.w);' +
      'gl_Position=vec4(q*ecran.xy+ecran.zw,0.,1.);t=uv;a=d.y;}';
    var COULEUR = 'precision mediump float;uniform sampler2D s;uniform float ombre;varying vec2 t;varying float a;void main(){vec4 c=texture2D(s,t);gl_FragColor=ombre>.5?vec4(.02,.015,.01,1.)*a:c*a;}';
    function shader(type, code) { var s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, SOMMET)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, COULEUR));
    gl.linkProgram(prog); gl.useProgram(prog);
    var U = {}; ['ecran', 'main1', 'vue', 'piv', 'bouge', 'cadre', 's', 'ombre'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    ['p', 'uv', 'd'].forEach(function (n, i) { gl.enableVertexAttribArray(gl.getAttribLocation(prog, n)); });
    var A = ['p', 'uv', 'd'].map(function (n) { return gl.getAttribLocation(prog, n); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    function texture(img) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (r) { gl.texParameteri(gl.TEXTURE_2D, r[0], r[1]); });
      return t;
    }
    // Grille de (c+1) x (l+1) points ; f(i, j) renvoie [x, y, u, v, déplacement, opacité]
    function grille(c, l, f) {
      var v = [], n = [], i, j;
      for (j = 0; j <= l; j++) for (i = 0; i <= c; i++) v.push.apply(v, f(i / c, j / l, i, j));
      for (j = 0; j < l; j++) for (i = 0; i < c; i++) { var k = j * (c + 1) + i; n.push(k, k + 1, k + c + 1, k + 1, k + c + 2, k + c + 1); }
      var bv = gl.createBuffer(), bn = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bn); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(n), gl.STATIC_DRAW);
      return { v: bv, n: bn, t: n.length };
    }
    function dessiner(m) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.n);
      A.forEach(function (a, i) { gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 24, i * 8); });
      gl.drawElements(gl.TRIANGLES, m.t, gl.UNSIGNED_SHORT, 0);
    }

    var cadre, photo, fond, parties;
    var tPlanche = texture(planche);
    function lisser(x, a, b) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    function courbe(pts, x) {
      if (x <= pts[0]) return pts[1];
      for (var i = 2; i < pts.length; i += 2) if (x <= pts[i]) { var k = (x - pts[i - 2]) / (pts[i] - pts[i - 2]); return pts[i - 1] + (pts[i + 1] - pts[i - 1]) * k; }
      return pts[pts.length - 1];
    }
    // Moyenne glissante, pour arrondir les courbes relevées à la main
    function doux(f, x, r) { var s = 0, p = 0; for (var k = -4; k <= 4; k++) { var w = Math.exp(-k * k / 5); s += w * f(x + k * r / 4); p += w; } return s / p; }

    function preparer() {
      cadre = /large/.test(image.currentSrc || image.src) ? CADRES.large : CADRES.petit;
      function uv(x, y) { return [(x - cadre[0]) / cadre[2], (y - cadre[1]) / cadre[3]]; }
      photo = texture(image);
      fond = grille(72, 60, function (a, b) { var x = cadre[0] + a * cadre[2], y = cadre[1] + b * cadre[3]; return [x, y, a, b, 0, 1]; });
      parties = YEUX.map(function (o) {
        function carre(r, u) { return grille(6, 6, function (a, b) { return [r[0] + a * r[2], r[1] + b * r[3], (u[0] + a * u[2]) / PLANCHE[0], (u[1] + b * u[3]) / PLANCHE[1], 0, 1]; }); }
        var x0 = o.haut[0], x1 = o.haut[o.haut.length - 2], K = .6;
        function H(x) { return doux(function (z) { return courbe(o.haut, z); }, x, 9); }
        function B(x) { return doux(function (z) { return courbe(o.bas, z); }, x, 9); }
        function ouvert(x) { return x <= x0 || x >= x1 ? 0 : Math.max(0, courbe(o.bas, x) - courbe(o.haut, x)); }
        function large(x) { return doux(ouvert, x, 190 * o.ech) * .9; }
        // Une paupière : bande de peau collée au bord de l'œil, étirée vers la fermeture
        function paupiere(sens, epais, part, bordure, marge) {
          return grille(80, 26, function (a, b, i, j) {
            var x = x0 - 150 + a * (x1 - x0 + 300), h = j === 0 ? -5 : j === 1 ? 1 : (epais - 1) * Math.pow((j - 1) / 25, 1.35) + 1;
            var y = (sens < 0 ? H(x) : B(x)) + sens * h;
            var dep = ouvert(x) * part, dou = large(x) * part, m = lisser(h, bordure * .3, epais * .3);
            var chute = 1 - lisser(h, bordure, epais), bout = lisser(Math.min(x - (x0 - 150), x1 + 150 - x), 0, 90);
            var d = (dep * (1 - m) + dou * m) * chute * (m > 0 ? 1 - m + m * bout : 1);
            var w = uv(x, y);
            return [x, y, w[0], w[1], -sens * d, j === 0 ? 0 : 1];
          });
        }
        return {
          iris: carre(o.iris, o.irisUV), pupille: carre(o.pupille, o.pupUV), centre: o.centre, ech: o.ech,
          ombre: grille(60, 3, function (a, b) { var x = x0 + a * (x1 - x0), y = H(x) + (b * 1.0) * 74 - 4; return [x, y, 0, 0, ouvert(x) * K, .62 * Math.pow(1 - b, 1.6)]; }),
          haut: paupiere(-1, 330 * (o.ech + 1) / 2, K, 20), bas: paupiere(1, 190, 1 - K, 16)
        };
      });
    }
    preparer();

    var L = 0, Ht = 0, ex, ey, ox, oy, dpr;
    function taille() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = boite.getBoundingClientRect(); L = r.width; Ht = r.height;
      if (!L || !Ht) return;
      toile.width = Math.round(L * dpr); toile.height = Math.round(Ht * dpr);
      gl.viewport(0, 0, toile.width, toile.height);
      var pos = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
      var e = Math.max(L / cadre[2], Ht / cadre[3]);
      ex = ey = e; ox = (L - cadre[2] * e) * pos[0] / 100 - cadre[0] * e; oy = (Ht - cadre[3] * e) * pos[1] / 100 - cadre[1] * e;
      sale = true;
    }
    // Position à l'écran (dans la boîte) -> position dans la photo
    function versPhoto(x, y) { return [(x - ox) / ex, (y - oy) / ey]; }

    /* ---- Ce qu'elle ressent ---- */
    var paup = [0, 0], cible = [0, 0], pup = 1, pupC = 1, vue = [0, 0], vueC = [0, 0], or = [0, 0], orV = [0, 0];
    var main = [1500, 1500, 0, 0], mainC = [0, 0], temps = 0, sale = true, visible = true, boucle = 0, dernier = 0;
    var clin = null, prochain = 2.6, prochaineOreille = 5, detente = 0, force = null, dernierRegard = -9, dernierContact = -9;

    api.cligner = function (lent) { clin = { t: 0, d: lent ? [.55, .35, .8] : [.13, .05, .2] }; reveiller(); };
    api.fermer = function (v) { force = v; reveiller(); };
    api.oreille = function (n) { orV[n] += calme ? 0 : (n ? 420 : 520); reveiller(); };
    api.surprise = function () { detente = 0; pupC = 1.28; dernierContact = temps; clin = null; api.oreille(0); setTimeout(function () { api.oreille(1); }, 90); reveiller(); };
    api.reveil = function () { detente = 0; force = null; reveiller(); };
    // x, y dans la boîte ; dx, dy : sens du geste
    api.caresse = function (x, y, dx, dy) {
      dernierContact = temps;
      if (x !== undefined && !calme) { var p = versPhoto(x, y), n = Math.hypot(dx, dy) || 1, f = Math.min(52, n / ex * 2); main[0] = p[0]; main[1] = p[1]; mainC = [dx / n * f, dy / n * f]; }
      reveiller();
    };
    api.apaiser = function (q) { detente = Math.max(0, Math.min(1, detente + q)); dernierContact = temps; reveiller(); };
    api.regarder = function (x, y) {
      var p = versPhoto(x, y);
      vueC = [Math.max(-1, Math.min(1, (p[0] - 1700) / 1500)), Math.max(-1, Math.min(1, (p[1] - 1450) / 1300))];
      dernierRegard = temps; reveiller();
    };
    function vers(a, b, v, dt) { return a + (b - a) * (1 - Math.exp(-v * dt)); }

    function avancer(dt) {
      temps += dt;
      // Clignements et petits coups d'œil spontanés
      if (!calme && force === null) {
        prochain -= dt; prochaineOreille -= dt;
        if (prochain < 0) { if (detente < .5) api.cligner(Math.random() < .55); prochain = 4 + Math.random() * 5; }
        if (prochaineOreille < 0) { api.oreille(Math.random() < .5 ? 0 : 1); prochaineOreille = 5 + Math.random() * 8; }
        if (temps - dernierRegard > 4) { vueC = [Math.sin(temps * .23) * .35, Math.sin(temps * .17 + 1) * .2]; }
      }
      if (temps - dernierContact > 5) detente = Math.max(0, detente - dt * .22);
      if (temps - dernierContact > 1.6) pupC = 1 + Math.sin(temps * .5) * .04;
      var base = force !== null ? force : lisser(detente, .12, .95) * .97 + (calme ? 0 : .02);
      var c = 0;
      if (clin) {
        clin.t += dt; var d = clin.d, t = clin.t;
        c = t < d[0] ? lisser(t, 0, d[0]) : t < d[0] + d[1] ? 1 : 1 - lisser(t, d[0] + d[1], d[0] + d[1] + d[2]);
        if (t > d[0] + d[1] + d[2]) clin = null;
      }
      paup[0] = Math.max(vers(paup[0], base, force !== null ? 14 : 4.5, dt), 0); paup[1] = paup[0];
      cible = [Math.max(paup[0], c), Math.max(paup[1], c)];
      pup = vers(pup, pupC, 5, dt);
      vue[0] = vers(vue[0], vueC[0], 7, dt); vue[1] = vers(vue[1], vueC[1], 7, dt);
      for (var i = 0; i < 2; i++) { orV[i] += (-or[i] * 420 - orV[i] * 17) * dt; or[i] += orV[i] * dt; }
      main[2] = vers(main[2], mainC[0], 16, dt); main[3] = vers(main[3], mainC[1], 16, dt);
      mainC[0] = vers(mainC[0], 0, 5, dt); mainC[1] = vers(mainC[1], 0, 5, dt);
      api.ferme = cible[0]; api.sommeil = detente;
    }

    function peindre() {
      gl.uniform4f(U.ecran, 2 * ex / L, -2 * ey / Ht, 2 * ox / L - 1, 1 - 2 * oy / Ht);
      gl.uniform4f(U.main1, main[0], main[1], main[2], main[3]);
      gl.uniform4f(U.vue, calme ? 0 : vue[0], calme ? 0 : vue[1], 0, 0);
      gl.uniform4f(U.cadre, cadre[0], cadre[1], cadre[2], cadre[3]);
      var souffle = calme ? 0 : Math.sin(temps * (1.5 - .5 * detente)) * (.55 + detente * .5);
      function reg(px, py, sx, sy, f) { gl.uniform4f(U.piv, px, py, sx, sy); gl.uniform4f(U.bouge, or[0], or[1], souffle, f); }
      gl.uniform1f(U.ombre, 0);
      gl.bindTexture(gl.TEXTURE_2D, photo); reg(0, 0, 1, 1, 0); dessiner(fond);
      gl.bindTexture(gl.TEXTURE_2D, tPlanche);
      parties.forEach(function (p) { dessiner(p.iris); });
      parties.forEach(function (p) {
        // La pupille glisse vers ce qu'elle regarde : on déplace le pivot avec elle
        var e = p.ech, dx = vue[0] * 34 * e, dy = vue[1] * 20 * e, sx = pup, sy = 1 + (pup - 1) * .35;
        if (calme) dx = dy = 0;
        reg(p.centre[0] + (sx === 1 ? 0 : 0), p.centre[1], sx, sy, 0);
        gl.uniform4f(U.ecran, 2 * ex / L, -2 * ey / Ht, 2 * (ox + dx * ex) / L - 1, 1 - 2 * (oy + dy * ey) / Ht);
        dessiner(p.pupille);
      });
      gl.uniform4f(U.ecran, 2 * ex / L, -2 * ey / Ht, 2 * ox / L - 1, 1 - 2 * oy / Ht);
      gl.uniform1f(U.ombre, 1);
      parties.forEach(function (p, i) { reg(0, 0, 1, 1, cible[i]); dessiner(p.ombre); });
      gl.uniform1f(U.ombre, 0);
      gl.bindTexture(gl.TEXTURE_2D, photo);
      parties.forEach(function (p, i) { reg(0, 0, 1, 1, cible[i] * 1.07); dessiner(p.bas); dessiner(p.haut); });
    }
    function image1(ms) {
      boucle = 0;
      var dt = Math.min(.05, dernier ? (ms - dernier) / 1000 : .016); dernier = ms;
      avancer(dt); peindre();
      if (visible && !document.hidden && (!calme || temps - dernierContact < 8 || force !== null || clin)) boucle = requestAnimationFrame(image1); else dernier = 0;
    }
    function reveiller() { if (!boucle && visible) { boucle = requestAnimationFrame(image1); } }

    toile.addEventListener('webglcontextlost', function (e) { e.preventDefault(); toile.remove(); api.actif = false; visible = false; });
    new ResizeObserver(function () { taille(); if (!boucle) { peindre(); } }).observe(boite);
    image.addEventListener('load', function () { preparer(); taille(); reveiller(); });
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) reveiller(); }).observe(boite);
    document.addEventListener('visibilitychange', reveiller);
    taille(); avancer(.016); peindre();
    image.parentNode.insertAdjacentElement('afterend', toile);
    api.actif = true;
    reveiller();
    if (reglages.pret) reglages.pret(api);
  }
  return api;
};

/* Caresser le portrait en glissant dessus. dire(quoi) reçoit : 'caresse', 'dort', 'brusque' ou 'reveil'.
   Renvoie une fonction qui caresse une fois, pour les boutons. */
window.Caresses = function (boite, P, dire) {
  'use strict';
  var g = null, calme = 0, dort = false, retour, O = window.Outils;
  function reveil(quoi) { dort = false; calme = 0; P.reveil(); if (quoi) dire(quoi); }
  function une(cx, cy) {
    O.haptique(); window.Dossier.plus('caresses'); window.Poils.ajouter(cx, cy, 1);
    calme++; P.apaiser(.17); boite.classList.toggle('asleep', calme >= 6);
    if (calme >= 6 && !dort) { dort = true; dire('dort'); } else dire(dort ? 'dort' : 'caresse');
    clearTimeout(retour);
    retour = setTimeout(function () { boite.classList.remove('asleep'); if (dort) reveil('reveil'); else calme = 0; }, 6500);
  }
  boite.addEventListener('pointerdown', function (e) { if (!e.target.closest('button,a,input,form')) g = { x: e.clientX, y: e.clientY, d: 0, t: e.timeStamp }; });
  addEventListener('pointermove', function (e) {
    var r = boite.getBoundingClientRect();
    if (e.pointerType === 'mouse' || g) P.regarder(e.clientX - r.left, e.clientY - r.top);
    if (!g) return;
    var dx = e.clientX - g.x, dy = e.clientY - g.y;
    P.caresse(e.clientX - r.left, e.clientY - r.top, dx, dy);
    g.d += Math.hypot(dx, dy); g.x = e.clientX; g.y = e.clientY;
    if (g.d < 150) return;
    var v = g.d / Math.max(1, e.timeStamp - g.t); g.d = 0; g.t = e.timeStamp;
    if (v > 2.6) { window.Dossier.plus('brusques'); boite.classList.remove('asleep'); reveil('brusque'); P.surprise(); } else une(e.clientX, e.clientY);
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, function () { g = null; }); });
  return function () {
    var r = boite.getBoundingClientRect(), x = r.width * (.35 + Math.random() * .3), y = r.height * (.2 + Math.random() * .2);
    P.caresse(x, y, 26, 8); une(r.left + x, r.top + y);
  };
};
