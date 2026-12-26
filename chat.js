/* Chacounette dessinée. Chaque fonction renvoie le texte d'un dessin SVG, utilisé par les jeux, les schémas et le pied de page. */
(function (g) {
  'use strict';
  var C = { poil: '#93887a', clair: '#c8bba4', ventre: '#e6dcc9', raie: '#51483f', ombre: '#7b7165', nez: '#b9745c', oreille: '#c99c88', iris: '#a8b877', iris2: '#76884c', trait: '#2f2822', moustache: '#b3a894' };
  // Rayure effilée : une courbe épaisse au milieu, pointue aux deux bouts
  function raie(x0, y0, cx, cy, x1, y1, e, c) {
    var dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1, nx = -dy / n * e, ny = dx / n * e;
    return '<path d="M' + x0 + ' ' + y0 + 'Q' + (cx + nx).toFixed(1) + ' ' + (cy + ny).toFixed(1) + ' ' + x1 + ' ' + y1 + 'Q' + (cx - nx).toFixed(1) + ' ' + (cy - ny).toFixed(1) + ' ' + x0 + ' ' + y0 + 'Z" fill="' + (c || C.raie) + '"/>';
  }
  function miroir(s, x) { return '<g transform="translate(' + 2 * x + ' 0) scale(-1 1)">' + s + '</g>'; }
  function svg(vb, corps, attr) { return '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" ' + (attr || 'aria-hidden="true"') + '>' + corps + '</svg>'; }

  /* Tête de face. Les groupes .oreille-g, .oreille-d, .paupiere et .pupille se pilotent en CSS ou en JS. */
  function tete(id) {
    id = id || 't';
    var oreille = '<g class="oreille"><path d="M88 168C74 112 72 62 84 34c3-7 10-8 16-3 30 24 62 52 84 84-34 6-68 24-96 53Z" fill="' + C.poil + '"/><path d="M100 146c-9-36-11-68-4-92 22 18 44 38 60 60-22 6-40 16-56 32Z" fill="' + C.oreille + '"/><path d="M104 138c-2-20 0-38 6-54 6 14 14 26 26 38-12 3-22 8-32 16Z" fill="' + C.clair + '" opacity=".75"/></g>';
    var oeil = '<g class="oeil"><clipPath id="' + id + 'o"><path d="M100 205c8-24 30-36 52-32 16 3 27 15 30 33-12 16-28 24-46 21-17-2-29-10-36-22Z"/></clipPath>' +
      '<path class="contour" d="M92 208c8-32 34-46 62-41 20 4 33 19 37 42-15 21-35 31-57 27-20-3-34-13-42-28Z" fill="' + C.trait + '"/>' +
      '<g clip-path="url(#' + id + 'o)"><rect x="90" y="160" width="100" height="80" fill="' + C.iris + '"/><ellipse cx="141" cy="222" rx="44" ry="26" fill="#cdd79c" opacity=".55"/><path d="M90 160h100v26c-30-14-70-14-100 6Z" fill="' + C.iris2 + '" opacity=".75"/>' +
      '<g class="pupille"><ellipse cx="141" cy="200" rx="12" ry="27" fill="#17130f"/></g><circle cx="152" cy="187" r="6" fill="#fff" opacity=".92"/>' +
      '<path class="paupiere" d="M80 100h124v66c-34-8-84-8-124 6Z" fill="' + C.poil + '"/></g><path class="clos" opacity="0" d="M98 209c18 21 66 23 90 2" fill="none" stroke="' + C.trait + '" stroke-width="7" stroke-linecap="round"/></g>';
    var joue = raie(78, 214, 58, 214, 38, 226, 5) + raie(84, 236, 62, 242, 44, 256, 5) + raie(96, 256, 80, 266, 66, 280, 4);
    var moust = '<g class="moustaches" fill="none" stroke="' + C.moustache + '" stroke-width="2.4" stroke-linecap="round"><path d="M150 262C110 254 64 252 14 262"/><path d="M150 270C110 270 66 276 22 294"/><path d="M152 278C120 284 86 298 54 322"/></g>';
    var moitie = oreille, dessus = oeil + '<g clip-path="url(#' + id + 'c)">' + joue + '</g>', forme = 'M200 92c40 0 78 8 104 34 32 30 50 66 50 104 0 38-26 66-62 84-28 14-60 22-92 22s-64-8-92-22c-36-18-62-46-62-84 0-38 18-74 50-104 26-26 64-34 104-34Z';
    return '<clipPath id="' + id + 'c"><path d="' + forme + '"/></clipPath><g class="oreilles"><g class="oreille-g">' + moitie + '</g><g class="oreille-d">' + miroir(moitie, 200) + '</g></g>' +
      '<path class="crane" d="' + forme + '" fill="' + C.poil + '"/>' +
      '<path d="M200 158c-10 26-20 46-18 70 2 10 34 10 36 0 2-24-8-44-18-70Z" fill="' + C.clair + '" opacity=".55"/>' +
      '<path d="M136 162c-24 2-42 14-52 34 20-16 44-20 76-16 4-10-6-18-24-18ZM264 162c24 2 42 14 52 34-20-16-44-20-76-16-4-10 6-18 24-18Z" fill="' + C.clair + '"/>' +
      '<path d="M200 236c-28-6-62 6-70 32-6 24 18 46 44 48 12 1 20-3 26-9 6 6 14 10 26 9 26-2 50-24 44-48-8-26-42-38-70-32Z" fill="' + C.ventre + '"/>' +
      raie(200, 96, 200, 122, 200, 154, 6) + raie(176, 97, 178, 126, 188, 158, 6) + raie(224, 97, 222, 126, 212, 158, 6) + raie(148, 104, 150, 130, 164, 156, 5) + raie(252, 104, 250, 130, 236, 156, 5) + raie(122, 118, 122, 136, 130, 154, 4) + raie(278, 118, 278, 136, 270, 154, 4) +
      dessus + miroir(dessus.split(id + 'o').join(id + 'p'), 200) +
      '<path d="M200 270c-9 0-21-8-22-16-1-6 6-9 22-9s23 3 22 9c-1 8-13 16-22 16Z" fill="' + C.nez + '"/><path d="M184 252c8-3 24-3 32 0" stroke="#d79a84" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<path class="bouche" d="M200 270v11m0 0c-5 11-20 13-29 4m29-4c5 11 20 13 29 4" fill="none" stroke="' + C.trait + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g fill="' + C.raie + '" opacity=".55"><circle cx="160" cy="266" r="2.4"/><circle cx="152" cy="276" r="2.4"/><circle cx="164" cy="280" r="2.4"/><circle cx="240" cy="266" r="2.4"/><circle cx="248" cy="276" r="2.4"/><circle cx="236" cy="280" r="2.4"/></g>' +
      moust + miroir(moust, 200);
  }

  /* Endormie, couchée en rond de profil. */
  function dort() {
    return '<g class="corps"><path d="M96 214C92 150 140 74 236 62c104-12 204 34 232 104 8 20 8 36 2 48Z" fill="' + C.poil + '"/>' +
      '<path d="M96 214c0-20 8-38 20-48 90 40 250 44 356 20 2 10 1 20-2 28Z" fill="' + C.ombre + '" opacity=".45"/>' +
      raie(250, 62, 238, 100, 246, 140, 9) + raie(288, 62, 286, 104, 296, 150, 10) + raie(328, 70, 332, 112, 344, 158, 10) + raie(366, 84, 376, 124, 388, 164, 9) + raie(402, 104, 416, 138, 424, 170, 8) + raie(434, 130, 448, 156, 450, 180, 6) + raie(214, 66, 200, 92, 204, 118, 7) + '</g>' +
      '<path class="queue" d="M466 176c22 18 12 44-22 46-64 4-150 4-214-4-16-2-16-22 2-22 66 0 128 2 186-4 20-2 30-20 48-16Z" fill="' + C.ombre + '"/><path d="M250 197c-14-1-22 3-22 11 0 7 8 11 20 12 5-7 6-16 2-23Z" fill="' + C.raie + '"/>' +
      raie(296, 198, 292, 209, 296, 221, 6) + raie(340, 198, 337, 209, 341, 222, 6) + raie(384, 195, 382, 208, 387, 221, 6) + raie(426, 189, 426, 204, 434, 219, 6) +
      '<g class="tete-dort"><g class="oreille-dort-g"><path d="M58 96c-8-26-8-46 0-58 3-5 8-5 12-1 18 14 32 28 42 44Z" fill="' + C.poil + '"/><path d="M66 82c-4-14-4-26 0-34 10 8 20 18 28 28Z" fill="' + C.oreille + '"/></g><g class="oreille-dort-d"><path d="M148 74c8-22 20-38 32-44 5-2 9 1 10 6 4 20 2 42-6 64Z" fill="' + C.poil + '"/><path d="M160 74c6-12 12-22 20-28 2 12 0 26-4 40Z" fill="' + C.oreille + '"/></g>' +
      '<path d="M120 66c44 0 82 30 84 76 2 42-34 72-84 74-52 2-90-28-90-70 0-46 42-80 90-80Z" fill="' + C.poil + '"/>' +
      '<path d="M112 152c-26-4-52 8-54 30-2 20 22 32 48 33 10 0 16-2 21-6 5 4 13 5 22 4 24-3 42-17 38-36-5-20-30-28-52-24-9 1-14 1-23-1Z" fill="' + C.ventre + '"/>' +
      raie(118, 68, 117, 88, 119, 112, 5) + raie(98, 70, 98, 92, 107, 114, 5) + raie(138, 70, 139, 92, 131, 114, 5) + raie(76, 78, 76, 96, 86, 112, 4) + raie(160, 78, 161, 96, 152, 112, 4) + raie(44, 120, 52, 124, 62, 122, 4) + raie(36, 142, 46, 146, 56, 143, 4) + raie(196, 118, 186, 124, 176, 122, 4) + raie(203, 140, 192, 146, 182, 143, 4) +
      '<g class="yeux-clos" fill="none" stroke="' + C.trait + '" stroke-width="5" stroke-linecap="round"><path d="M66 137c9 10 25 11 35 2"/><path d="M137 139c10 9 26 8 35-2"/></g>' +
      '<g class="yeux-ouverts" opacity="0"><ellipse cx="84" cy="135" rx="23" ry="17" fill="' + C.trait + '"/><ellipse cx="84" cy="136" rx="18" ry="13" fill="' + C.iris + '"/><ellipse cx="85" cy="136" rx="5" ry="12" fill="#17130f"/><circle cx="90" cy="130" r="3" fill="#fff"/><ellipse cx="155" cy="135" rx="23" ry="17" fill="' + C.trait + '"/><ellipse cx="155" cy="136" rx="18" ry="13" fill="' + C.iris + '"/><ellipse cx="154" cy="136" rx="5" ry="12" fill="#17130f"/><circle cx="160" cy="130" r="3" fill="#fff"/></g>' +
      '<path d="M119 172c-7 0-15-6-16-11-1-5 5-7 16-7s17 2 16 7c-1 5-9 11-16 11Z" fill="' + C.nez + '"/><path d="M119 172v7m0 0c-4 8-14 9-20 3m20-3c4 8 14 9 20 3" fill="none" stroke="' + C.trait + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<g fill="none" stroke="' + C.moustache + '" stroke-width="2.2" stroke-linecap="round"><path d="M78 172C50 168 28 168 6 174"/><path d="M78 180c-24 0-44 6-62 16"/><path d="M162 172c28-5 50-5 70 0"/><path d="M162 180c24-1 42 3 58 10"/></g></g>' +
      '<path d="M150 222c-14 0-26-6-24-16 2-11 20-14 38-12 18 1 32 8 31 18-1 9-20 10-45 10Z" fill="' + C.clair + '"/><path d="M146 210v9m14-9v9" stroke="' + C.ombre + '" stroke-width="3" stroke-linecap="round"/>';
  }

  /* Assise, vue de dos, pour la fenêtre. */
  function dos() {
    return '<path class="queue-dos" d="M206 344c40 10 74 2 84 34 8 28-6 70-30 84-10 6-20-6-12-15 14-16 20-38 12-52-10-18-46-12-74-18Z" fill="' + C.poil + '"/><path d="M281 432c-4 14-12 25-21 30-10 6-20-6-12-15 5-6 9-13 12-20 6 5 14 6 21 5Z" fill="' + C.raie + '"/>' + raie(262, 354, 258, 366, 246, 372, 5) + raie(291, 384, 276, 390, 264, 388, 5) + raie(290, 412, 276, 412, 265, 406, 5) +
      '<path d="M150 136c44 0 62 40 74 92 10 44 24 74 22 108-2 32-40 44-96 44s-94-12-96-44c-2-34 12-64 22-108 12-52 30-92 74-92Z" fill="' + C.poil + '"/>' +
      '<path d="M54 336c2-34 12-58 20-88 0 50 20 88 76 88s76-38 76-88c8 30 18 54 20 88-2 32-40 44-96 44s-94-12-96-44Z" fill="' + C.ombre + '" opacity=".4"/>' +
      raie(150, 140, 150, 240, 150, 366, 9) + [[178, 62], [208, 72], [240, 80], [274, 86], [308, 88]].map(function (r, i) { var y = r[0], l = r[1]; return raie(150 - l, y + 14, 150 - l * .62, y - 4, 150 - 20, y + 4, 6) + raie(150 + l, y + 14, 150 + l * .62, y - 4, 150 + 20, y + 4, 6); }).join('') +
      '<g class="tete-dos"><path d="M92 84c-8-30-8-52 0-66 3-5 9-5 13-1 18 14 30 28 38 44Z" fill="' + C.poil + '"/><path d="M208 84c8-30 8-52 0-66-3-5-9-5-13-1-18 14-30 28-38 44Z" fill="' + C.poil + '"/><path d="M96 74c-5-20-5-36-1-48 6 4 12 10 17 15-8 8-13 20-16 33ZM204 74c5-20 5-36 1-48-6 4-12 10-17 15 8 8 13 20 16 33Z" fill="' + C.ombre + '"/>' +
      '<path d="M150 46c42 0 70 26 70 62 0 34-28 58-70 58s-70-24-70-58c0-36 28-62 70-62Z" fill="' + C.poil + '"/>' + raie(150, 50, 150, 96, 150, 160, 7) + raie(128, 52, 120, 86, 128, 126, 5) + raie(172, 52, 180, 86, 172, 126, 5) + raie(104, 64, 98, 88, 104, 112, 4) + raie(196, 64, 202, 88, 196, 112, 4) + '</g>';
  }
  /* Assise, de face. */
  function assise(id) {
    return '<path d="M206 344c40 10 74 2 84 34 8 28-6 70-30 84-10 6-20-6-12-15 14-16 20-38 12-52-10-18-46-12-74-18Z" fill="' + C.poil + '"/><path d="M281 432c-4 14-12 25-21 30-10 6-20-6-12-15 5-6 9-13 12-20 6 5 14 6 21 5Z" fill="' + C.raie + '"/>' + raie(262, 354, 258, 366, 246, 372, 5) + raie(291, 384, 276, 390, 264, 388, 5) +
      '<path d="M150 136c44 0 62 40 74 92 10 44 24 74 22 108-2 32-40 44-96 44s-94-12-96-44c-2-34 12-64 22-108 12-52 30-92 74-92Z" fill="' + C.poil + '"/>' +
      raie(82, 232, 96, 236, 112, 234, 6) + raie(74, 262, 90, 268, 108, 264, 6) + raie(66, 294, 82, 300, 100, 296, 6) + raie(218, 232, 204, 236, 188, 234, 6) + raie(226, 262, 210, 268, 192, 264, 6) + raie(234, 294, 218, 300, 200, 296, 6) +
      '<path d="M150 150c26 0 34 26 34 56 0 40-12 70-34 70s-34-30-34-70c0-30 8-56 34-56Z" fill="' + C.ventre + '"/>' +
      '<path d="M108 250c-6 40-10 74-8 104 0 18 12 26 28 26 14 0 20-8 20-22l2-60 2 60c0 14 6 22 20 22 16 0 28-8 28-26 2-30-2-64-8-104-20 20-64 20-84 0Z" fill="' + C.poil + '"/><path d="M100 350c0 20 12 30 28 30 14 0 20-8 20-22v-4c-14-8-34-10-48-4ZM200 350c0 20-12 30-28 30-14 0-20-8-20-22v-4c14-8 34-10 48-4Z" fill="' + C.clair + '"/><path d="M114 366v12m14-13v14m44-14v14m14-13v12" stroke="' + C.ombre + '" stroke-width="3" stroke-linecap="round"/>' +
      '<g transform="translate(46 -4) scale(.52)">' + tete(id || 'f') + '</g>';
  }
  // La même tête, yeux fermés (pour une image fixe)
  function fermer(s) { return s.replace(/class="paupiere"/g, 'class="paupiere" transform="translate(0 74)"').replace(/class="contour"/g, 'class="contour" opacity="0"').replace(/class="clos" opacity="0"/g, 'class="clos"'); }
  g.Chat = { fermer: fermer, couleurs: C, tete: tete, dort: dort, dos: dos, assise: assise, svg: svg,
    svgTete: function (id, a) { return svg('0 0 400 350', tete(id), a); }, svgDort: function (a) { return svg('0 0 500 226', dort(), a); }, svgDos: function (a) { return svg('40 0 270 480', dos(), a); } };
})(typeof window === 'undefined' ? module.exports : window);
