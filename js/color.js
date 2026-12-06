(function () {
  'use strict';

  /* Pictures: class "f" = tap to fill, "l" = outline only, "k" = black detail. viewBox 0 0 400 400 */
  const star = (cx, cy, r) => `<polygon class="f" points="${Kid.starPoints(cx, cy, r, r * 0.45)}"/>`;
  const petals = [0, 60, 120, 180, 240, 300]
    .map((a) => `<ellipse class="f" cx="200" cy="92" rx="30" ry="44" transform="rotate(${a} 200 140)"/>`).join('');

  const PICTURES = [
    { name: 'House', svg: `
      <rect class="f" x="0" y="0" width="400" height="300"/>
      <circle class="f" cx="335" cy="68" r="36"/>
      <path class="f" d="M50 120 a28 28 0 0 1 10-52 a36 36 0 0 1 66-8 a26 26 0 0 1 34 40 z"/>
      <path class="f" d="M0 300 Q100 272 200 300 T400 296 V400 H0Z"/>
      <rect class="f" x="245" y="100" width="32" height="55"/>
      <rect class="f" x="110" y="170" width="180" height="150"/>
      <polygon class="f" points="88,178 200,84 312,178"/>
      <rect class="f" x="178" y="240" width="46" height="80" rx="4"/>
      <circle class="k" cx="214" cy="282" r="5"/>
      <rect class="f" x="126" y="194" width="42" height="42"/>
      <rect class="f" x="234" y="194" width="42" height="42"/>
      <path class="l" d="M147 194 V236 M126 215 H168 M255 194 V236 M234 215 H276"/>
      <rect class="f" x="336" y="230" width="24" height="84"/>
      <circle class="f" cx="348" cy="205" r="44"/>
      <circle class="f" cx="45" cy="345" r="12"/><circle class="f" cx="80" cy="360" r="10"/>` },
    { name: 'Fish', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 362 Q100 334 200 362 T400 356 V400 H0Z"/>
      <path class="f" d="M40 365 C20 320 60 290 40 250 C30 230 55 220 60 240 C75 280 45 300 65 362 Z"/>
      <path class="f" d="M340 360 C320 310 360 290 345 240 C340 225 362 222 365 238 C378 290 350 310 365 358Z"/>
      <path class="f" d="M150 145 Q190 75 245 145 Z"/>
      <path class="f" d="M175 255 Q200 305 232 252Z"/>
      <polygon class="f" points="275,200 352,140 336,200 352,262"/>
      <ellipse class="f" cx="190" cy="200" rx="105" ry="70"/>
      <path class="f" d="M206 133 Q226 200 206 267 L236 262 Q256 200 236 138Z"/>
      <path class="l" d="M140 160 Q160 200 140 240"/>
      <circle class="f" cx="122" cy="185" r="16"/><circle class="k" cx="118" cy="185" r="7"/>
      <path class="l" d="M90 218 Q100 226 110 214"/>
      <circle class="f" cx="70" cy="115" r="14"/><circle class="f" cx="95" cy="72" r="10"/><circle class="f" cx="62" cy="40" r="8"/>
      ${star(300, 330, 22)}` },
    { name: 'Flower', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M192 300 V180 H208 V300Z"/>
      <path class="f" d="M200 262 C160 232 130 242 118 252 C140 277 175 282 200 262Z"/>
      <path class="f" d="M200 236 C240 206 270 216 282 226 C262 251 225 256 200 236Z"/>
      <path class="f" d="M140 305 H260 L245 390 H155Z"/>
      <rect class="f" x="128" y="288" width="144" height="28" rx="6"/>
      ${petals}
      <circle class="f" cx="200" cy="140" r="34"/>
      <circle class="k" cx="188" cy="133" r="5"/><circle class="k" cx="212" cy="133" r="5"/>
      <path class="l" d="M186 150 Q200 162 214 150"/>
      <circle class="f" cx="55" cy="60" r="30"/>
      <path class="f" d="M300 70 a20 20 0 0 1 20-30 a28 28 0 0 1 50 6 a18 18 0 0 1 8 24z"/>` },
    { name: 'Car', svg: `
      <rect class="f" x="0" y="0" width="400" height="300"/>
      <circle class="f" cx="60" cy="65" r="34"/>
      <rect class="f" x="0" y="300" width="400" height="100"/>
      <rect class="f" x="20" y="345" width="70" height="14" rx="7"/><rect class="f" x="165" y="345" width="70" height="14" rx="7"/><rect class="f" x="310" y="345" width="70" height="14" rx="7"/>
      <path class="f" d="M50 280 V232 Q50 210 75 205 L120 200 L160 145 Q168 135 182 135 H275 Q290 135 300 148 L335 200 L355 205 Q375 212 375 235 V280 Z"/>
      <path class="f" d="M140 200 L170 158 H215 V200Z"/>
      <path class="f" d="M230 158 H270 Q278 158 284 166 L310 200 H230Z"/>
      <path class="l" d="M222 205 V272"/><rect class="k" x="232" y="215" width="20" height="7" rx="3"/>
      <ellipse class="f" cx="362" cy="230" rx="9" ry="12"/>
      <circle class="f" cx="120" cy="285" r="38"/><circle class="f" cx="120" cy="285" r="15"/>
      <circle class="f" cx="300" cy="285" r="38"/><circle class="f" cx="300" cy="285" r="15"/>` },
    { name: 'Cat', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M270 330 C350 330 365 250 332 218 C320 207 303 222 314 236 C335 262 325 300 270 305Z"/>
      <ellipse class="f" cx="200" cy="300" rx="90" ry="75"/>
      <ellipse class="f" cx="200" cy="312" rx="45" ry="45"/>
      <ellipse class="f" cx="160" cy="368" rx="28" ry="16"/><ellipse class="f" cx="240" cy="368" rx="28" ry="16"/>
      <polygon class="f" points="120,135 135,48 188,105"/><polygon class="f" points="280,135 265,48 212,105"/>
      <circle class="f" cx="200" cy="160" r="85"/>
      <ellipse class="f" cx="165" cy="150" rx="16" ry="20"/><ellipse class="k" cx="167" cy="152" rx="6" ry="12"/>
      <ellipse class="f" cx="235" cy="150" rx="16" ry="20"/><ellipse class="k" cx="233" cy="152" rx="6" ry="12"/>
      <polygon class="f" points="189,182 211,182 200,196"/>
      <path class="l" d="M200 196 Q190 213 178 206 M200 196 Q210 213 222 206"/>
      <path class="l" d="M150 190 L95 180 M150 200 L95 205 M250 190 L305 180 M250 200 L305 205"/>` },
    { name: 'Butterfly', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 400 V360 Q60 335 120 360 T240 355 T400 360 V400Z"/>
      <path class="f" d="M195 180 C150 60 40 50 50 130 C55 175 120 200 195 195Z"/>
      <path class="f" d="M205 180 C250 60 360 50 350 130 C345 175 280 200 205 195Z"/>
      <path class="f" d="M195 205 C120 205 70 260 100 300 C130 335 185 290 195 220Z"/>
      <path class="f" d="M205 205 C280 205 330 260 300 300 C270 335 215 290 205 220Z"/>
      <circle class="f" cx="110" cy="122" r="22"/><circle class="f" cx="290" cy="122" r="22"/>
      <circle class="f" cx="135" cy="262" r="16"/><circle class="f" cx="265" cy="262" r="16"/>
      <ellipse class="f" cx="200" cy="215" rx="14" ry="72"/>
      <circle class="f" cx="200" cy="132" r="20"/>
      <path class="l" d="M193 116 Q180 72 160 60 M207 116 Q220 72 240 60"/>
      <circle class="k" cx="160" cy="60" r="7"/><circle class="k" cx="240" cy="60" r="7"/>` },
    { name: 'Rocket', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <circle class="f" cx="325" cy="320" r="48"/>
      <ellipse class="l" cx="325" cy="320" rx="72" ry="16"/>
      ${star(70, 70, 24)}${star(330, 80, 18)}${star(60, 300, 16)}${star(120, 200, 12)}
      <circle class="f" cx="300" cy="190" r="10"/>
      <path class="f" d="M165 300 Q200 395 235 300Z"/>
      <path class="f" d="M182 300 Q200 350 218 300Z"/>
      <path class="f" d="M162 220 L112 300 L168 292Z"/>
      <path class="f" d="M238 220 L288 300 L232 292Z"/>
      <path class="f" d="M160 110 H240 Q250 200 238 302 H162 Q150 200 160 110Z"/>
      <path class="f" d="M200 38 Q238 68 240 110 H160 Q162 68 200 38Z"/>
      <circle class="f" cx="200" cy="175" r="30"/><circle class="f" cx="200" cy="175" r="19"/>` },
    { name: 'Ice cream', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M140 222 L200 385 L260 222Z"/>
      <path class="l" d="M160 250 L238 268 M168 280 L229 294 M178 310 L219 320"/>
      <circle class="f" cx="158" cy="200" r="46"/><circle class="f" cx="242" cy="200" r="46"/>
      <circle class="f" cx="200" cy="140" r="52"/>
      <path class="l" d="M200 72 Q205 45 225 36"/>
      <circle class="f" cx="200" cy="80" r="18"/>
      <rect class="f" x="170" y="125" width="18" height="8" rx="4" transform="rotate(30 179 129)"/>
      <rect class="f" x="215" y="115" width="18" height="8" rx="4" transform="rotate(-25 224 119)"/>
      <rect class="f" x="140" y="190" width="18" height="8" rx="4" transform="rotate(-40 149 194)"/>
      <rect class="f" x="245" y="195" width="18" height="8" rx="4" transform="rotate(50 254 199)"/>
      <rect class="f" x="195" y="160" width="18" height="8" rx="4" transform="rotate(10 204 164)"/>
      ${star(60, 70, 22)}${star(345, 90, 18)}` },
  ];

  const COLORS = [
    { name: 'red', hex: '#ff3b3b' }, { name: 'orange', hex: '#ff8c1a' }, { name: 'yellow', hex: '#ffd60a' },
    { name: 'light green', hex: '#9be564' }, { name: 'green', hex: '#2ecc40' }, { name: 'light blue', hex: '#8fdcff' },
    { name: 'blue', hex: '#1e7bff' }, { name: 'purple', hex: '#9b59f6' }, { name: 'pink', hex: '#ff8ec7' },
    { name: 'peach', hex: '#ffd1a4' }, { name: 'brown', hex: '#9a6230' }, { name: 'gray', hex: '#a7a7b3' },
    { name: 'black', hex: '#2d2a32' }, { name: 'white', hex: '#ffffff' },
  ];

  let color = COLORS[0].hex;

  // Mouse / pen cursor: a paint drop in the chosen color
  function setFillCursor(hex) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44">' +
      '<path d="M18 3 C18 3 5 19 5 28 a13 13 0 0 0 26 0 C31 19 18 3 18 3Z" fill="' + hex +
      '" stroke="#2d2a32" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M11 27 a7 7 0 0 0 5 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></svg>';
    document.documentElement.style.setProperty('--cur-fill',
      `url("data:image/svg+xml,${encodeURIComponent(svg)}") 18 3, var(--cur-tap)`);
  }
  setFillCursor(color);
  let history = [];
  const wrap = document.getElementById('picWrap');
  const picker = document.getElementById('picker');

  function svgFor(p) {
    return `<svg class="pic" viewBox="-4 -4 408 408" preserveAspectRatio="xMidYMid meet">${p.svg}</svg>`;
  }

  function load(i) {
    wrap.innerHTML = svgFor(PICTURES[i]);
    history = [];
    Kid.save('kid-color-pic', i);
    picker.classList.add('hidden');
    Kid.say(PICTURES[i].name);
  }

  wrap.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.f');
    if (!el) return;
    const prev = el.style.fill || '';
    if (prev === color) return;
    history.push({ el, prev });
    el.style.fill = color;
    Kid.sfx.pop();
  });

  // Palette
  const row = document.getElementById('colors');
  COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (i === 0 ? ' sel' : '');
    b.style.background = c.hex;
    b.setAttribute('aria-label', c.name);
    b.onclick = () => {
      color = c.hex;
      setFillCursor(c.hex);
      row.querySelectorAll('.swatch').forEach((s) => s.classList.remove('sel'));
      b.classList.add('sel');
      Kid.say(c.name);
    };
    row.appendChild(b);
  });

  // Picture picker
  const grid = document.getElementById('picGrid');
  PICTURES.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'pic-choice';
    b.setAttribute('aria-label', p.name);
    b.innerHTML = svgFor(p);
    b.onclick = () => { Kid.sfx.pop(); load(i); };
    grid.appendChild(b);
  });

  document.getElementById('pics').onclick = () => picker.classList.remove('hidden');
  picker.addEventListener('click', (e) => { if (e.target === picker) picker.classList.add('hidden'); });
  document.getElementById('undo').onclick = () => {
    const h = history.pop();
    if (h) { h.el.style.fill = h.prev; Kid.sfx.whoosh(); }
  };
  document.getElementById('reset').onclick = () => {
    wrap.querySelectorAll('.f').forEach((el) => { el.style.fill = ''; });
    history = [];
    Kid.sfx.whoosh();
  };

  const saved = parseInt(Kid.load('kid-color-pic'), 10);
  wrap.innerHTML = svgFor(PICTURES[saved >= 0 && saved < PICTURES.length ? saved : 0]);
  picker.classList.remove('hidden');
})();
