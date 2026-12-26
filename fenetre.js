/* La fenêtre dessinée : le ciel, la lumière et Chacounette changent avec l'heure.
   Utilisation : var f = Fenetre(boite) ; f.regler(14.5) */
window.Fenetre = (function () {
  'use strict';
  var CIEL = [[0, '#0b1230', '#1d2b55'], [5, '#141c44', '#3b4070'], [6.6, '#40518a', '#e79b78'], [8, '#7fb0de', '#f6dcb8'], [11, '#5aa5e6', '#cfe8f7'], [16, '#5c9fdd', '#e7ecd9'], [18.6, '#5d78b8', '#f5a86c'], [20, '#33427f', '#b9627a'], [21.6, '#131c46', '#34386a'], [24, '#0b1230', '#1d2b55']];
  var MUR = [[0, '#37314a'], [5.5, '#4a4056'], [8, '#e3d5bf'], [12, '#efe6d6'], [17, '#ead9bd'], [19.5, '#dcb58a'], [21.5, '#c0946a'], [23, '#6b5358'], [24, '#37314a']];
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function mele(a, b, k) { a = hex(a); b = hex(b); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }
  function entre(t, h, n) { for (var i = 1; i < t.length; i++) if (h <= t[i][0]) { var k = (h - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return mele(t[i - 1][n], t[i][n], k); } return t[0][n]; }
  function borne(v) { return Math.max(0, Math.min(1, v)); }
  // 1 en plein jour, 0 la nuit
  function jour(h) { return borne((h - 6) / 1.8) * borne((20.6 - h) / 1.8); }
  var n = 0;

  function toits() {
    var loin = 'M240 452l60-34 60 34v-30h14v38l60-30 70 40 40-52 60 52h40l50-44 60 44 40-20 60 34h60l40-30 40 30v120H240Z';
    var pres = 'M240 520h40l70-58 70 58h36v-54h22v18l46-36 84 72h30v-34h20v34h46l66-54 66 54h30v-46h18v46h76v80H240Z';
    var f = ''; [[320, 508], [346, 508], [500, 512], [540, 512], [566, 512], [700, 540], [744, 512], [790, 512], [900, 540], [286, 540], [430, 540], [620, 540], [846, 540]].forEach(function (p, i) { f += '<rect x="' + p[0] + '" y="' + p[1] + '" width="12" height="16" rx="1.5" style="--n:' + (i % 5) + '"/>'; });
    return '<path class="loin" d="' + loin + '"/><path class="pres" d="' + pres + '"/><g class="lumieres" fill="#ffd98a">' + f + '</g>';
  }
  function etoiles() {
    var s = '', g = 7; function r() { g = (g * 16807) % 2147483647; return g / 2147483647; }
    for (var i = 0; i < 46; i++) s += '<circle cx="' + (255 + r() * 690).toFixed(0) + '" cy="' + (65 + r() * 300).toFixed(0) + '" r="' + (0.8 + r() * 1.5).toFixed(1) + '"/>';
    return s;
  }
  var pot = '<path d="M0 0c-6-44-30-60-44-62 2 26 16 48 40 60ZM2 0C4-54 26-84 46-90c2 34-12 70-40 90ZM0 0C-8-40-4-86 4-104 14-80 14-36 6 0Z" fill="#6f8f58"/><path d="M0 0C-8-40-4-86 4-104 6-70 6-36 3 0Z" fill="#587445"/><path d="M-30 0h64l-9 54c-1 6-5 8-10 8h-26c-5 0-9-2-10-8Z" fill="#c9785a"/><path d="M-34-4h72v14h-72Z" fill="#d88c6d"/>';
  var casse = '<path d="M-40 0c-20-6-40-26-46-46 26 2 48 18 60 40ZM-30 4C-60-20-96-24-116-18c14 24 50 34 84 26Z" fill="#6f8f58"/><path d="M-34 14l24-44 30 8-6 34ZM22 14l6-30 30 12-6 18Z" fill="#c9785a"/><path d="M-60 14c10-14 40-16 60-10 26-8 60-2 72 10Z" fill="#5a4334"/>';

  return function (boite) {
    var id = 'fen' + (++n), C = window.Chat;
    boite.innerHTML = '<svg viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + 'c" x1="0" y1="0" x2="0" y2="1"><stop class="c1" offset="0"/><stop class="c2" offset=".86"/></linearGradient><clipPath id="' + id + 'v"><rect x="250" y="60" width="700" height="500"/></clipPath>' +
      '<radialGradient id="' + id + 'l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs>' +
      '<rect class="mur" width="1200" height="760"/>' +
      '<g clip-path="url(#' + id + 'v)"><rect x="250" y="60" width="700" height="500" fill="url(#' + id + 'c)"/><g class="etoiles" fill="#fff">' + etoiles() + '</g>' +
      '<g class="soleil"><circle r="74" fill="#fff3cf" opacity=".28"/><circle r="38" fill="#fff0c2"/></g><g class="lune"><mask id="' + id + 'm"><circle r="30" fill="#fff"/><circle cx="13" cy="-7" r="26" fill="#000"/></mask><circle r="30" fill="#f1efe4" mask="url(#' + id + 'm)"/></g>' +
      '<g class="nuages" fill="#fff"><path d="M0 0c-16 0-26-9-24-20 2-10 13-14 23-12C4-46 20-52 34-46c10-10 32-6 34 10 14-2 24 8 22 19-2 12-12 17-24 17Z"/><path transform="translate(330 -60) scale(.7)" d="M0 0c-16 0-26-9-24-20 2-10 13-14 23-12C4-46 20-52 34-46c10-10 32-6 34 10 14-2 24 8 22 19-2 12-12 17-24 17Z"/></g>' + toits() + '</g>' +
      '<g class="cadre"><path fill-rule="evenodd" d="M226 36h748v548H226ZM254 64v492h332V64ZM614 64v492h332V64Z"/><path d="M254 300h332v12H254ZM614 300h332v12H614Z"/><path d="M586 300h28v50h-28Z" opacity=".5"/></g>' +
      '<path class="rideau" d="M120 0h170c4 150-20 260-40 380-8 60 8 140 12 206H110C98 400 102 160 120 0ZM1080 0H910c-4 150 20 260 40 380 8 60-8 140-12 206h152c12-186 8-426-10-586Z"/><g class="plis"><path d="M160 0c-10 200-8 400-2 586h20C170 420 170 200 184 0ZM226 0c-2 140-14 250-24 360l12 40c14-110 38-260 40-400ZM1040 0c10 200 8 400 2 586h-20c8-166 8-386-6-586ZM974 0c2 140 14 250 24 360l-12 40c-14-110-38-260-40-400Z"/></g>' +
      '<path class="tablette" d="M176 580h848v34H176Z"/><path class="tablette2" d="M190 614h820v16H190Z"/>' +
      '<g class="pot" transform="translate(372 520)">' + pot + '</g><g class="casse" transform="translate(400 744)">' + casse + '</g>' +
      '<g class="pose dos" transform="translate(520 226) scale(.94)">' + C.dos() + '</g><g class="pose face" transform="translate(520 226) scale(.94)">' + C.assise(id + 'a') + '</g><g class="pose dort" transform="translate(452 366) scale(.96)">' + C.dort() + '</g>' +
      '<rect class="nuit" width="1200" height="760" fill="#0c1230"/><circle class="lampe" cx="120" cy="90" r="560" fill="url(#' + id + 'l)"/></svg>';
    var svg = boite.firstChild, q = function (s) { return svg.querySelector(s); };
    var e = {}; ['c1', 'c2', 'mur', 'etoiles', 'soleil', 'lune', 'nuages', 'loin', 'pres', 'lumieres', 'cadre', 'rideau', 'plis', 'tablette', 'tablette2', 'pot', 'casse', 'nuit', 'lampe'].forEach(function (k) { e[k] = q('.' + k); });
    var poses = Array.prototype.slice.call(svg.querySelectorAll('.pose'));
    function regler(h) {
      h = ((h % 24) + 24) % 24;
      var j = jour(h), haut = entre(CIEL, h, 1), bas = entre(CIEL, h, 2);
      e.c1.setAttribute('stop-color', haut); e.c2.setAttribute('stop-color', bas);
      e.mur.setAttribute('fill', entre(MUR, h, 1));
      e.etoiles.style.opacity = borne(1 - j * 1.6); e.nuages.style.opacity = .25 + j * .6; e.nuages.setAttribute('transform', 'translate(' + (300 + ((h * 34) % 420)) + ' 190)');
      var s = (h - 6.2) / 14.2, l = ((h + 24 - 19.6) % 24) / 11.6;
      e.soleil.setAttribute('transform', 'translate(' + (230 + s * 740) + ' ' + (500 - Math.sin(borne(s) * Math.PI) * 360) + ')'); e.soleil.style.opacity = s > -.05 && s < 1.05 ? 1 : 0;
      e.lune.setAttribute('transform', 'translate(' + (270 + l * 660) + ' ' + (470 - Math.sin(borne(l) * Math.PI) * 330) + ')'); e.lune.style.opacity = l < 1 ? borne(1.1 - j) : 0;
      e.loin.setAttribute('fill', mele('#1b2348', '#a9b9c6', j)); e.pres.setAttribute('fill', mele('#0f1530', '#8a6f63', j));
      e.lumieres.style.opacity = borne(1 - j * 1.5) * (h > 0.5 && h < 5.5 ? .28 : 1);
      e.cadre.setAttribute('fill', mele('#6d6a83', '#fbf8f1', j)); e.tablette.setAttribute('fill', mele('#77738c', '#fffdf7', j)); e.tablette2.setAttribute('fill', mele('#4d4a63', '#d9cfbd', j));
      e.rideau.setAttribute('fill', mele('#3f1f38', '#9a3f4b', j)); e.plis.setAttribute('fill', mele('#2e1530', '#7f2f3b', j));
      var soir = borne((h - 18.6) / 1.4) * borne((23.2 - h) / .6) + borne((h - 6) / .4) * borne((8 - h) / .8);
      e.lampe.style.opacity = soir * .75; e.nuit.style.opacity = borne(1 - j) * .34 * (1 - soir * .7);
      var brise = h >= 3 && h < 7; e.pot.style.display = brise ? 'none' : ''; e.casse.style.display = brise ? '' : 'none';
      var pose = window.Outils.moment(h).pose;
      poses.forEach(function (p) { p.style.display = p.classList.contains(pose) ? '' : 'none'; });
    }
    regler(window.Outils.heureParis());
    return { regler: regler, svg: svg };
  };
})();
