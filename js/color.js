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
    { name: 'Dog', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 330 Q200 300 400 330 V400 H0Z"/>
      <path class="f" d="M290 300 C340 290 350 240 335 220 C328 212 316 218 322 230 C330 250 318 275 285 280Z"/>
      <ellipse class="f" cx="220" cy="295" rx="95" ry="55"/>
      <rect class="f" x="140" y="315" width="30" height="55" rx="14"/><rect class="f" x="270" y="315" width="30" height="55" rx="14"/>
      <circle class="f" cx="150" cy="190" r="78"/>
      <path class="f" d="M85 150 C50 160 45 240 80 250 C95 230 95 180 95 160Z"/>
      <path class="f" d="M215 150 C250 160 255 240 220 250 C205 230 205 180 205 160Z"/>
      <ellipse class="f" cx="150" cy="225" rx="40" ry="30"/>
      <ellipse class="k" cx="150" cy="208" rx="13" ry="9"/>
      <path class="l" d="M150 217 V232 M132 238 Q150 252 168 238"/>
      <circle class="k" cx="122" cy="175" r="9"/><circle class="k" cx="178" cy="175" r="9"/>
      <path class="f" d="M140 244 Q150 275 160 244Z"/>
      <circle class="f" cx="340" cy="60" r="32"/>` },
    { name: 'Tree', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 340 Q200 310 400 340 V400 H0Z"/>
      <path class="f" d="M175 345 L182 220 H218 L225 345Z"/>
      <path class="f" d="M200 40 C120 40 80 100 95 150 C55 170 60 240 120 245 C150 265 250 265 280 245 C340 240 345 170 305 150 C320 100 280 40 200 40Z"/>
      <circle class="f" cx="150" cy="120" r="16"/><circle class="f" cx="250" cy="110" r="16"/><circle class="f" cx="200" cy="170" r="16"/>
      <circle class="f" cx="130" cy="200" r="16"/><circle class="f" cx="275" cy="195" r="16"/>
      <path class="l" d="M200 300 Q180 320 185 345"/>
      <circle class="f" cx="330" cy="330" r="16"/>
      <path class="f" d="M40 70 a18 18 0 0 1 20-26 a24 24 0 0 1 44 4 a16 16 0 0 1 6 22z"/>` },
    { name: 'Boat', svg: `
      <rect class="f" x="0" y="0" width="400" height="290"/>
      <circle class="f" cx="330" cy="70" r="36"/>
      <path class="f" d="M30 120 a20 20 0 0 1 20-28 a28 28 0 0 1 50 4 a18 18 0 0 1 8 24z"/>
      <path class="f" d="M195 60 V230 H90Z"/>
      <path class="f" d="M210 40 V230 H320Z"/>
      <rect class="f" x="196" y="35" width="12" height="205"/>
      <path class="f" d="M208 40 L250 52 L208 64Z"/>
      <path class="f" d="M60 240 H340 L300 300 H100Z"/>
      <circle class="f" cx="150" cy="265" r="11"/><circle class="f" cx="200" cy="265" r="11"/><circle class="f" cx="250" cy="265" r="11"/>
      <path class="f" d="M0 290 Q50 270 100 290 T200 290 T300 290 T400 290 V400 H0Z"/>
      <path class="l" d="M40 340 Q60 330 80 340 M250 360 Q270 350 290 360 M150 380 Q170 370 190 380"/>` },
    { name: 'Turtle', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 330 Q200 300 400 330 V400 H0Z"/>
      <ellipse class="f" cx="110" cy="310" rx="22" ry="30"/><ellipse class="f" cx="270" cy="310" rx="22" ry="30"/>
      <path class="f" d="M300 260 Q350 250 345 285 Z"/>
      <circle class="f" cx="330" cy="225" r="38"/>
      <circle class="k" cx="342" cy="215" r="6"/>
      <path class="l" d="M335 240 Q348 248 358 238"/>
      <path class="f" d="M70 280 Q80 140 200 140 Q320 140 320 280Z"/>
      <polygon class="f" points="200,165 240,190 230,235 170,235 160,190"/>
      <path class="f" d="M95 270 Q100 215 150 200 L170 235 L150 275Z"/>
      <path class="f" d="M305 270 Q300 215 250 200 L230 235 L250 275Z"/>
      <path class="f" d="M170 235 H230 L250 275 H150Z"/>
      <rect class="f" x="60" y="270" width="270" height="22" rx="11"/>
      <circle class="f" cx="60" cy="60" r="30"/>` },
    { name: 'Rainbow', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M20 300 A180 180 0 0 1 380 300 H350 A150 150 0 0 0 50 300Z"/>
      <path class="f" d="M50 300 A150 150 0 0 1 350 300 H320 A120 120 0 0 0 80 300Z"/>
      <path class="f" d="M80 300 A120 120 0 0 1 320 300 H290 A90 90 0 0 0 110 300Z"/>
      <path class="f" d="M110 300 A90 90 0 0 1 290 300 H260 A60 60 0 0 0 140 300Z"/>
      <path class="f" d="M140 300 A60 60 0 0 1 260 300Z"/>
      <path class="f" d="M0 320 C10 280 60 280 70 300 C90 270 140 280 135 320Z"/>
      <path class="f" d="M265 320 C260 280 310 270 330 300 C340 280 390 280 400 320Z"/>
      <path class="f" d="M0 320 H400 V400 H0Z"/>
      <circle class="f" cx="345" cy="60" r="32"/>
      ${star(60, 60, 20)}${star(200, 70, 14)}` },
    { name: 'Bird', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 300 H400 V320 H0Z"/>
      <path class="l" d="M180 300 V325 M220 300 V325"/>
      <path class="f" d="M95 210 L20 185 L40 230 L20 260 Z"/>
      <ellipse class="f" cx="190" cy="215" rx="110" ry="80"/>
      <path class="f" d="M140 200 Q200 160 245 210 Q200 265 140 200Z"/>
      <circle class="f" cx="270" cy="150" r="58"/>
      <path class="f" d="M318 145 L370 160 L318 175Z"/>
      <circle class="f" cx="285" cy="135" r="15"/><circle class="k" cx="289" cy="135" r="7"/>
      <path class="f" d="M250 95 Q255 60 280 70 Q270 80 265 95Z"/>
      <circle class="f" cx="60" cy="60" r="30"/>
      <path class="f" d="M300 50 a18 18 0 0 1 20-26 a24 24 0 0 1 44 4 a16 16 0 0 1 6 22z"/>` },
    { name: 'Castle', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 350 Q200 330 400 350 V400 H0Z"/>
      <path class="f" d="M50 350 V140 H70 V115 H90 V140 H110 V115 H130 V140 H150 V350Z"/>
      <path class="f" d="M250 350 V140 H270 V115 H290 V140 H310 V115 H330 V140 H350 V350Z"/>
      <path class="f" d="M150 350 V190 H170 V170 H190 V190 H210 V170 H230 V190 H250 V350Z"/>
      <path class="f" d="M170 350 V290 Q200 255 230 290 V350Z"/>
      <path class="l" d="M200 270 V350"/>
      <path class="f" d="M85 200 Q100 180 115 200 V230 H85Z"/><path class="f" d="M285 200 Q300 180 315 200 V230 H285Z"/>
      <path class="f" d="M190 215 Q200 200 210 215 V240 H190Z"/>
      <rect class="f" x="98" y="45" width="5" height="72"/><path class="f" d="M103 45 L140 58 L103 72Z"/>
      <rect class="f" x="298" y="45" width="5" height="72"/><path class="f" d="M303 45 L340 58 L303 72Z"/>
      <circle class="f" cx="200" cy="80" r="30"/>` },
    { name: 'Cupcake', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M110 230 H290 L265 370 H135Z"/>
      <path class="l" d="M150 230 L160 370 M200 230 V370 M250 230 L240 370"/>
      <path class="f" d="M95 235 C60 225 80 180 115 185 C110 140 170 130 180 160 C185 110 250 110 250 155 C270 130 320 160 300 195 C330 205 320 245 290 235Z"/>
      <circle class="f" cx="200" cy="95" r="26"/>
      <path class="l" d="M205 70 Q215 45 240 40"/>
      <rect class="f" x="140" y="190" width="18" height="8" rx="4" transform="rotate(30 149 194)"/>
      <rect class="f" x="225" y="175" width="18" height="8" rx="4" transform="rotate(-30 234 179)"/>
      <rect class="f" x="190" y="205" width="18" height="8" rx="4"/>
      <rect class="f" x="260" y="205" width="18" height="8" rx="4" transform="rotate(45 269 209)"/>
      ${star(60, 70, 22)}${star(340, 80, 18)}${star(345, 300, 16)}${star(55, 310, 14)}` },
    { name: 'Snowman', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 330 Q200 300 400 330 V400 H0Z"/>
      <circle class="f" cx="200" cy="290" r="80"/>
      <circle class="f" cx="200" cy="175" r="58"/>
      <path class="l" d="M145 175 L80 130 M255 175 L320 130 M95 140 L85 118 M305 140 L315 118"/>
      <circle class="f" cx="200" cy="85" r="44"/>
      <rect class="f" x="150" y="40" width="100" height="14" rx="5"/>
      <rect class="f" x="165" y="0" width="70" height="44"/>
      <circle class="k" cx="185" cy="78" r="6"/><circle class="k" cx="215" cy="78" r="6"/>
      <path class="f" d="M200 90 L240 100 L200 104Z"/>
      <path class="f" d="M150 125 H250 V145 H150Z"/>
      <path class="f" d="M225 140 H250 V200 H225Z"/>
      <circle class="k" cx="200" cy="170" r="6"/><circle class="k" cx="200" cy="195" r="6"/><circle class="k" cx="200" cy="270" r="7"/>
      <circle class="f" cx="50" cy="60" r="10"/><circle class="f" cx="340" cy="50" r="10"/><circle class="f" cx="330" cy="230" r="10"/><circle class="f" cx="60" cy="250" r="10"/>` },
    { name: 'Dinosaur', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 340 Q200 315 400 340 V400 H0Z"/>
      <path class="f" d="M300 170 L320 140 L335 175 Z"/><path class="f" d="M250 165 L262 128 L282 165Z"/><path class="f" d="M195 175 L205 140 L225 175Z"/><path class="f" d="M140 195 L145 165 L170 190Z"/>
      <path class="f" d="M30 300 C80 290 110 250 130 215 C160 165 260 150 300 190 C325 210 330 250 310 280 L300 345 H270 L265 300 H175 L170 345 H140 L135 300 C100 315 60 315 30 300Z"/>
      <path class="f" d="M290 195 C300 140 330 90 365 95 C395 100 395 140 370 150 C350 158 335 175 330 215Z"/>
      <circle class="k" cx="365" cy="115" r="6"/>
      <path class="l" d="M375 135 Q385 135 390 128"/>
      <ellipse class="f" cx="220" cy="255" rx="40" ry="22"/>
      <circle class="f" cx="160" cy="240" r="10"/><circle class="f" cx="270" cy="240" r="9"/>
      <circle class="f" cx="70" cy="70" r="32"/>` },
    { name: 'Balloons', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 360 Q200 340 400 360 V400 H0Z"/>
      <path class="l" d="M200 330 Q150 250 110 175"/><path class="l" d="M200 330 Q185 220 175 120"/>
      <path class="l" d="M200 330 Q225 230 240 115"/><path class="l" d="M200 330 Q250 260 295 180"/>
      <path class="l" d="M200 330 Q200 270 205 225"/>
      <ellipse class="f" cx="110" cy="130" rx="48" ry="58"/><path class="f" d="M102 186 L118 186 L110 176Z"/>
      <ellipse class="f" cx="175" cy="75" rx="48" ry="58"/><path class="f" d="M167 131 L183 131 L175 121Z"/>
      <ellipse class="f" cx="245" cy="70" rx="48" ry="58"/><path class="f" d="M237 126 L253 126 L245 116Z"/>
      <ellipse class="f" cx="295" cy="135" rx="48" ry="58"/><path class="f" d="M287 191 L303 191 L295 181Z"/>
      <ellipse class="f" cx="205" cy="170" rx="48" ry="58"/><path class="f" d="M197 226 L213 226 L205 216Z"/>
      <path class="f" d="M185 325 H215 L222 345 H178Z"/>` },
    { name: 'Hot air balloon', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <ellipse class="f" cx="70" cy="300" rx="55" ry="22"/><ellipse class="f" cx="335" cy="70" rx="50" ry="20"/>
      <path class="f" d="M200 30 C110 30 80 110 100 170 C115 215 160 245 175 270 H225 C240 245 285 215 300 170 C320 110 290 30 200 30Z"/>
      <path class="f" d="M200 30 C160 50 150 130 165 190 C172 225 180 250 185 270 H215 C220 250 228 225 235 190 C250 130 240 50 200 30Z"/>
      <path class="l" d="M178 270 L170 315 M222 270 L230 315"/>
      <rect class="f" x="165" y="315" width="70" height="50" rx="6"/>
      <path class="l" d="M165 335 H235"/>` },
    { name: 'Train', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <rect class="f" x="0" y="330" width="400" height="70"/>
      <path class="l" d="M0 345 H400"/>
      <rect class="f" x="40" y="170" width="160" height="120" rx="10"/>
      <rect class="f" x="60" y="190" width="50" height="45" rx="6"/>
      <rect class="f" x="200" y="210" width="130" height="80" rx="10"/>
      <rect class="f" x="250" y="150" width="30" height="60"/><path class="f" d="M240 150 H290 L285 135 H245Z"/>
      <circle class="f" cx="255" cy="100" r="18"/><circle class="f" cx="285" cy="70" r="24"/>
      <path class="f" d="M330 260 L360 290 H330Z"/>
      <circle class="f" cx="90" cy="305" r="28"/><circle class="f" cx="170" cy="305" r="28"/><circle class="f" cx="280" cy="305" r="28"/>
      <circle class="k" cx="90" cy="305" r="6"/><circle class="k" cx="170" cy="305" r="6"/><circle class="k" cx="280" cy="305" r="6"/>` },
    { name: 'Whale', svg: `
      <rect class="f" x="0" y="0" width="400" height="220"/>
      <path class="f" d="M0 220 Q50 205 100 220 T200 220 T300 220 T400 220 V400 H0Z"/>
      <path class="f" d="M60 230 C60 150 160 120 240 140 C300 155 330 200 330 240 C330 290 260 310 190 305 C110 300 60 285 60 230Z"/>
      <path class="f" d="M320 230 C345 215 360 185 385 175 C380 205 375 215 360 230 C375 245 380 260 385 285 C360 275 345 250 320 245Z"/>
      <path class="f" d="M75 255 C120 290 230 300 320 255 C300 290 250 305 190 305 C130 302 90 285 75 255Z"/>
      <circle class="k" cx="115" cy="210" r="8"/>
      <path class="l" d="M180 140 C175 110 165 90 150 80 M180 140 C185 110 195 90 210 80 M180 140 V75"/>` },
    { name: 'Owl', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <circle class="f" cx="330" cy="70" r="40"/>
      <rect class="f" x="0" y="320" width="400" height="30" rx="12"/>
      <path class="f" d="M200 80 C120 80 100 150 105 220 C110 290 150 325 200 325 C250 325 290 290 295 220 C300 150 280 80 200 80Z"/>
      <path class="f" d="M115 95 L130 60 L160 88Z"/><path class="f" d="M285 95 L270 60 L240 88Z"/>
      <path class="f" d="M150 230 C160 300 240 300 250 230 C240 210 160 210 150 230Z"/>
      <circle class="f" cx="160" cy="160" r="38"/><circle class="f" cx="240" cy="160" r="38"/>
      <circle class="k" cx="160" cy="160" r="14"/><circle class="k" cx="240" cy="160" r="14"/>
      <path class="f" d="M190 190 L210 190 L200 215Z"/>
      <path class="f" d="M165 320 l-8 18 h16Z"/><path class="f" d="M235 320 l-8 18 h16Z"/>` },
    { name: 'Apple', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M200 110 C150 80 70 100 70 200 C70 290 130 360 175 360 C190 360 195 352 200 352 C205 352 210 360 225 360 C270 360 330 290 330 200 C330 100 250 80 200 110Z"/>
      <path class="f" d="M195 115 C195 90 190 70 180 50 L195 45 C208 70 210 90 208 115Z"/>
      <path class="f" d="M210 85 C230 45 280 40 300 55 C280 90 240 95 210 85Z"/>
      <ellipse class="f" cx="130" cy="180" rx="18" ry="35"/>` },
    { name: 'Octopus', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 350 Q100 330 200 350 T400 350 V400 H0Z"/>
      <circle class="f" cx="60" cy="80" r="14"/><circle class="f" cx="90" cy="40" r="9"/><circle class="f" cx="340" cy="110" r="12"/>
      <path class="f" d="M200 50 C120 50 95 120 105 190 C108 215 120 230 130 240 L292 240 C302 230 292 215 295 190 C305 120 280 50 200 50Z"/>
      <path class="f" d="M130 235 C110 270 70 280 60 320 C85 330 100 295 145 260Z"/>
      <path class="f" d="M160 240 C150 280 130 310 135 345 C160 345 165 300 180 255Z"/>
      <path class="f" d="M220 255 C235 300 240 345 265 345 C270 310 250 280 240 240Z"/>
      <path class="f" d="M255 260 C300 295 315 330 340 320 C330 280 290 270 270 235Z"/>
      <circle class="f" cx="165" cy="160" r="24"/><circle class="f" cx="235" cy="160" r="24"/>
      <circle class="k" cx="170" cy="165" r="10"/><circle class="k" cx="240" cy="165" r="10"/>
      <path class="l" d="M180 205 Q200 222 220 205"/>` },
    { name: 'Sun and clouds', svg: `
      <rect class="f" x="0" y="0" width="400" height="400"/>
      <path class="f" d="M0 330 Q120 290 220 320 T400 310 V400 H0Z"/>
      <path class="f" d="M231 178 L225 209 L265 201Z"/><path class="f" d="M211 229 L185 247 L219 270Z"/><path class="f" d="M161 251 L130 245 L138 285Z"/><path class="f" d="M110 231 L92 205 L69 239Z"/><path class="f" d="M88 181 L94 150 L54 158Z"/><path class="f" d="M108 130 L134 112 L100 89Z"/><path class="f" d="M158 108 L189 114 L181 74Z"/><path class="f" d="M209 128 L227 154 L250 120Z"/>
      <circle class="f" cx="160" cy="180" r="60"/>
      <circle class="k" cx="140" cy="170" r="7"/><circle class="k" cx="180" cy="170" r="7"/>
      <path class="l" d="M135 200 Q160 220 185 200"/>
      <path class="f" d="M210 250 C190 250 185 215 215 210 C215 180 255 170 270 195 C285 170 330 175 330 210 C360 210 365 250 335 250Z"/>
      <path class="f" d="M260 120 C245 120 240 95 262 92 C265 70 295 65 305 85 C320 70 350 78 350 100 C370 102 370 120 352 120Z"/>` },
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
