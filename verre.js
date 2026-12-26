/* Verre posé sur une photo : ce qui est dessous est redessiné, courbé près des bords et adouci au centre.
   Safari ne sait pas courber l'arrière-plan d'un élément de page ; ici la photo est la nôtre, donc on la calcule.
   Verre.poser(element, image, { teinte: .38, flou: 7, loupe: 1, bord: 24 }) renvoie une fonction qui redessine, à rappeler si l'élément bouge.
   Sans WebGL, ou avec la transparence réduite, le verre de la feuille de style reste en place. */
window.Verre = (function () {
  'use strict';
  var refus = matchMedia('(prefers-reduced-transparency:reduce)').matches, gl, toile, U, copie, cx;
  var SOMMET = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  // T : taille de l'élément, M : marge de photo autour, r : arrondi, R : flou, o : teinte, z : loupe, E : largeur du bord, k : pixels par point
  var FOND = 'precision highp float;uniform sampler2D s;uniform vec2 T;uniform float M,r,k,R,o,z,E;' +
    'float champ(vec2 p){vec2 q=abs(p-T*.5)-T*.5+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}' +
    'vec3 lire(vec2 p){return texture2D(s,(p+M)/(T+2.*M)).rgb;}' +
    'void main(){vec2 p=gl_FragCoord.xy;float d=champ(p);if(d>1.){gl_FragColor=vec4(0.);return;}' +
    'vec2 e=vec2(1.5,0.);vec2 n=vec2(champ(p+e.xy)-champ(p-e.xy),champ(p+e.yx)-champ(p-e.yx));n/=max(length(n),1e-4);' +
    'float t=clamp(1.+d/(E*k),0.,1.),a=1.-sqrt(max(0.,1.-t*t)),F=36.*k;' +
    'vec2 q=T*.5+(p-T*.5)/z-n*a*F;vec3 v=vec3(0.);float L=R*k*(1.-t*.75);' +
    'if(L>.5){for(int i=0;i<18;i++){float f=float(i),l=sqrt((f+.5)/18.)*L,g=f*2.39996;v+=lire(q+l*vec2(cos(g),sin(g)));}v/=18.;}else v=lire(q);' +
    'v.r=mix(v.r,lire(q-n*a*F*.09).r,t);v.b=mix(v.b,lire(q+n*a*F*.09).b,t);' +
    'float g=dot(v,vec3(.3,.59,.11));v=mix(vec3(g),v,1.25)*1.06;v=mix(v,vec3(.085,.085,.1),o);' +
    'float h=dot(n,normalize(vec2(-.55,.83)));v+=t*t*(.04+.14*max(h,0.)+.08*max(-h,0.));' +
    'float c=smoothstep(1.,-1.,d);gl_FragColor=vec4(min(v,vec3(1.))*c,c);}';
  function ouvrir() {
    if (gl || refus) return !!gl;
    try {
      toile = document.createElement('canvas'); gl = toile.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      var P = gl.createProgram(); [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, FOND]].forEach(function (c) { var s = gl.createShader(c[0]); gl.shaderSource(s, c[1]); gl.compileShader(s); gl.attachShader(P, s); });
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw 0; gl.useProgram(P);
      U = {}; ['T', 'M', 'r', 'k', 'R', 'o', 'z', 'E'].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
      copie = document.createElement('canvas'); cx = copie.getContext('2d');
      toile.addEventListener('webglcontextlost', function () { refus = true; Array.prototype.forEach.call(document.querySelectorAll('.optique-ok'), function (e) { e.classList.remove('optique-ok'); }); });
    } catch (e) { gl = null; refus = true; }
    return !!gl;
  }
  function peindre(el, img, dessin, o) {
    var e = el.getBoundingClientRect(), b = img.getBoundingClientRect(), nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
    if (!e.width || !b.width || !nw || document.documentElement.classList.contains('opaque') || !ouvrir()) return false;
    var k = Math.min(devicePixelRatio || 1, 2), m = 44, w = Math.round(el.offsetWidth * k), h = Math.round(el.offsetHeight * k), M = m * k;
    var st = getComputedStyle(img), c = (st.objectFit === 'contain' ? Math.min : Math.max)(b.width / nw, b.height / nh), pos = st.objectPosition.split(' ').map(parseFloat);
    var x = b.left + (b.width - nw * c) * pos[0] / 100 - e.left, y = b.top + (b.height - nh * c) * pos[1] / 100 - e.top;
    try {
      copie.width = w + 2 * M; copie.height = h + 2 * M; cx.fillStyle = o.fond || '#0b0b0d'; cx.fillRect(0, 0, copie.width, copie.height);
      cx.drawImage(img, (x + m) * k, (y + m) * k, nw * c * k, nh * c * k); if (o.dessus) o.dessus(cx, k, m);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copie);
      toile.width = w; toile.height = h; gl.viewport(0, 0, w, h);
      gl.uniform2f(U.T, w, h); gl.uniform1f(U.M, M); gl.uniform1f(U.k, k); gl.uniform1f(U.r, Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, el.offsetWidth / 2, el.offsetHeight / 2) * k);
      gl.uniform1f(U.R, o.flou === undefined ? 7 : o.flou); gl.uniform1f(U.o, o.teinte === undefined ? .38 : o.teinte); gl.uniform1f(U.z, o.loupe || 1); gl.uniform1f(U.E, o.bord || 24);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      dessin.width = w; dessin.height = h; dessin.getContext('2d').drawImage(toile, 0, 0);
    } catch (x) { refus = true; return false; }
    return true;
  }
  function poser(el, img, o) {
    o = o || {}; if (!el || refus) return function () {};
    var dessin = document.createElement('canvas'), prevu = 0; dessin.className = 'optique'; dessin.setAttribute('aria-hidden', 'true');
    function faire() { prevu = 0; var ok = peindre(el, typeof img === 'function' ? img() : img, dessin, o); if (ok && !dessin.parentNode) el.prepend(dessin); el.classList.toggle('optique-ok', ok); }
    function redessiner() { if (!prevu) prevu = requestAnimationFrame(faire); }
    new ResizeObserver(redessiner).observe(el);
    if (typeof img !== 'function') { img.addEventListener('load', redessiner); new ResizeObserver(redessiner).observe(img); }
    redessiner(); return redessiner;
  }
  return { poser: poser };
})();
