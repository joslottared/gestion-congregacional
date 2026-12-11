/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
// Dibujos (SVG originales) de las animaciones que salen al enviar el informe en la encuesta.
// Se armaron en una página de prueba y se copiaron tal cual; por eso este archivo no lleva tipos.
// Las animaciones viven en animaciones.css (clases dentro de .anim).
// Los textos bíblicos son paráfrasis con su cita, no la redacción exacta de la Traducción del Nuevo Mundo.


export const TEXTOS = (sexo) => {
  const T = "¡Gracias por enviar tu informe!";
  const pr = sexo === "m" ? "precursora" : "precursor";
  return {
    publicador: [T, ""],
    regular: [T, "Tu ejemplo anima a la congregación."],
    auxiliar: [T, `¡Felicidades por ser ${pr} auxiliar este mes!`],
    visita: [T, `¡Felicidades por ser ${pr} auxiliar en el mes de la visita del superintendente!`],
    clases: [T, "¡Felicidades por asistir a la Escuela del Servicio de Precursor!"],
  };
};

export const CITAS = {
  1: ["Jehová valora tu duro trabajo.", "1 Corintios 15:58"],
  2: ["Siembra tu semilla por la mañana y no dejes descansar tus manos hasta la tarde.", "Eclesiastés 11:6"],
  3: ["Dios no olvida el amor que muestras por su nombre.", "Hebreos 6:10"],
  4: ["Sigue esforzándote, para que todos vean tu progreso.", "1 Timoteo 4:15"],
  5: ["La sabiduría verdadera clama en las calles y alza su voz en las plazas.", "Proverbios 1:20"],
};

// ---------- personajes originales (de perfil, mirando a la derecha; pies en y=190) ----------
function persona(sexo, papel, tono) {
  const piel = tono || "#e7b18a", pelo = "#3b2a22";
  const h = sexo === "h";
  const piernas = h
    ? `<rect class="pierna-a" x="104" y="150" width="9" height="38" rx="4" fill="#2f3e5c"/><rect class="pierna-b" x="111" y="150" width="9" height="38" rx="4" fill="#3a4b6e"/>`
    : `<rect class="pierna-a" x="105" y="168" width="7" height="22" rx="3" fill="${piel}"/><rect class="pierna-b" x="112" y="168" width="7" height="22" rx="3" fill="${piel}" opacity=".85"/>`;
  const zapatos = `<ellipse cx="111" cy="190" rx="9" ry="3.5" fill="#2a2a2a"/>`;
  const camisa = papel === "toca" || papel === "comp2" ? (h ? "#9cc3e6" : "#e98a7b") : papel === "pasa" ? (h ? "#f2c46d" : "#b7a3d9") : (h ? "#f1f1ec" : "#8fc4a8");
  const brazoColor = papel === "toca" || papel === "comp2" ? (h ? "#8fb6da" : "#e07c6d") : papel === "pasa" ? (h ? "#e0b45c" : "#a693cc") : (h ? "#e2e2dc" : "#7fb699");
  const torso = h
    ? `<rect x="99" y="108" width="26" height="46" rx="10" fill="${camisa}"/><path d="M114 110 l3 14 -3 6 -3 -6z" fill="${papel === "toca" ? "#1f3a5f" : "#8c2f39"}"/>`
    : `<rect x="100" y="108" width="24" height="34" rx="10" fill="${camisa}"/><path d="M98 138 h28 l6 34 h-40z" fill="${papel === "toca" ? "#5b6fa6" : "#6b5b8f"}"/>`;
  const comp = papel === "comp" || papel === "pasa";
  const pelo2 = comp ? (h ? "#1e1814" : "#6b4428") : pelo;
  let cabeza;
  if (h && !comp) // hermano que toca: pelo corto
    cabeza = `<circle cx="113" cy="92" r="15" fill="${piel}"/><path d="M98 90 q2 -16 16 -16 q12 0 14 12 q-8 -6 -18 -3 q-6 2 -12 7z" fill="${pelo2}"/>`;
  else if (h) // compañero: pelo chino y lentes
    cabeza = `<circle cx="113" cy="92" r="15" fill="${piel}"/><g fill="${pelo2}">${[[101,84],[104,78],[110,75],[117,75],[123,79],[99,91]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5.5"/>`).join("")}</g>
      <circle cx="120" cy="90" r="4" fill="none" stroke="#2a2f36" stroke-width="1.4"/><path d="M116 90 h-9" stroke="#2a2f36" stroke-width="1.4"/>`;
  else if (!comp) // hermana que toca: chongo
    cabeza = `<circle cx="99" cy="80" r="7" fill="${pelo2}"/><circle cx="113" cy="92" r="15" fill="${piel}"/><path d="M97 95 q-2 -22 16 -22 q14 0 15 13 q-9 -5 -16 -3 q-4 6 -10 16z" fill="${pelo2}"/>`;
  else // compañera: pelo largo suelto con diadema
    cabeza = `<path d="M100 82 q-8 26 -2 42 q10 4 16 -4 q-6 -16 -4 -34z" fill="${pelo2}"/><circle cx="113" cy="92" r="15" fill="${piel}"/>
      <path d="M98 94 q-3 -21 15 -21 q14 0 15 12 q-10 -4 -18 -2 q-6 4 -12 11z" fill="${pelo2}"/><path d="M101 80 q10 -8 22 -2" stroke="#e98a7b" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const cara = comp
    ? `<circle cx="120" cy="90" r="1.5" fill="#2a2a2a"/><path d="M117 98.5 q3.5 2.6 7 0z" fill="#8c3a2e"/>`
    : `<circle cx="120" cy="90" r="1.6" fill="#2a2a2a"/><path d="M118 98 q3 2 6 0" stroke="#a5604a" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  const bolsa = h
    ? `<rect x="88" y="140" width="18" height="14" rx="3" fill="#8a5a3b"/><path d="M93 140 v-3 h8 v3" stroke="#6d4429" stroke-width="2" fill="none"/>`
    : `<path d="M104 110 l-10 30" stroke="#a0664a" stroke-width="2.5"/><rect x="86" y="136" width="15" height="14" rx="4" fill="#b8744f"/>`;
  // quien toca levanta el brazo; el compañero lleva una tableta frente a él
  const brazo = papel === "pasa"
    ? `<rect x="113" y="112" width="8" height="24" rx="4" fill="${brazoColor}" transform="rotate(-70 117 114)"/>`
    : papel === "toca"
    ? `<rect class="brazo-toca" x="113" y="112" width="8" height="32" rx="4" fill="${brazoColor}"/>`
    : `<rect x="113" y="112" width="8" height="22" rx="4" fill="${brazoColor}" transform="rotate(-55 117 114)"/><rect x="124" y="114" width="5" height="18" rx="1.5" fill="#33415c" transform="rotate(12 126 123)"/><rect x="125" y="116" width="3" height="13" rx="1" fill="#9fd0f0" transform="rotate(12 126 123)"/>`;
  return `<g class="cuerpo">${piernas}${zapatos}${bolsa}${torso}${brazo}${cabeza}${cara}</g>`;
}

function escena1(sexo, comp) {
  const tejas = Array.from({ length: 6 }, (_, i) => `<path d="M${186 + i * 4} ${206 + i * 14} H${366 - i * 4}" stroke="#a9563f" stroke-width="2" opacity=".45"/>`).join("");
  const tablas = Array.from({ length: 11 }, (_, i) => `<line x1="188" y1="${262 + i * 16}" x2="360" y2="${262 + i * 16}" stroke="#e2c08f" stroke-width="1.5"/>`).join("");
  return `<svg viewBox="0 0 360 680" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Dos publicadores tocan una puerta y les abren">
    <defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a8"/><stop offset=".55" stop-color="#ffeccc"/><stop offset="1" stop-color="#fff6e6"/></linearGradient></defs>
    <rect width="360" height="680" fill="url(#cielo)"/>
    <circle cx="70" cy="110" r="34" fill="#ffcc6e" opacity=".85"/>
    <g class="nube" opacity=".9"><ellipse cx="60" cy="70" rx="34" ry="12" fill="#fff"/><ellipse cx="80" cy="62" rx="20" ry="12" fill="#fff"/></g>
    <g class="nube2" opacity=".8"><ellipse cx="40" cy="160" rx="28" ry="10" fill="#fff"/><ellipse cx="58" cy="153" rx="16" ry="10" fill="#fff"/></g>
    <!-- árbol y cerca al fondo -->
    <rect x="34" y="300" width="12" height="150" rx="5" fill="#8a5a3b"/>
    <circle cx="40" cy="290" r="44" fill="#7fb36b"/><circle cx="14" cy="318" r="28" fill="#6fa65d"/><circle cx="68" cy="314" r="30" fill="#8cc077"/>
    <g fill="#f6efe2" stroke="#e0d3bd" stroke-width="1.5">${Array.from({ length: 9 }, (_, i) => `<path d="M${2 + i * 18} 446 v-38 l6 -7 6 7 v38z"/>`).join("")}<rect x="0" y="420" width="166" height="6"/></g>
    <!-- casa -->
    <rect x="300" y="168" width="22" height="50" fill="#b85f48"/><rect x="296" y="162" width="30" height="10" rx="2" fill="#9c4e3a"/>
    <circle class="humo" cx="311" cy="150" r="8" fill="#fff"/><circle class="humo humo2" cx="311" cy="150" r="8" fill="#fff"/>
    <rect x="186" y="250" width="176" height="198" fill="#f4dcb4"/>${tablas}
    <path d="M170 256 L274 186 L378 256z" fill="#c9705a"/>${tejas}
    <rect x="252" y="210" width="44" height="34" rx="16" fill="#bfe0f2" stroke="#fff" stroke-width="4"/><line x1="274" y1="210" x2="274" y2="244" stroke="#fff" stroke-width="3"/>
    <!-- ventana -->
    <rect x="296" y="300" width="50" height="54" rx="3" fill="#bfe0f2" stroke="#fff" stroke-width="5"/>
    <path d="M298 302 q12 18 0 50z M344 302 q-12 18 0 50z" fill="#f3a7a0" opacity=".85"/>
    <line x1="321" y1="300" x2="321" y2="354" stroke="#fff" stroke-width="3"/>
    <rect x="288" y="296" width="8" height="62" rx="2" fill="#5b6fa6"/><rect x="346" y="296" width="8" height="62" rx="2" fill="#5b6fa6"/>
    <rect x="292" y="356" width="58" height="12" rx="3" fill="#8a5a3b"/>
    <g><circle cx="300" cy="354" r="6" fill="#e98a7b"/><circle cx="312" cy="352" r="6" fill="#f4c04f"/><circle cx="324" cy="354" r="6" fill="#e98a7b"/><circle cx="336" cy="352" r="6" fill="#f4c04f"/></g>
    <!-- techito y puerta -->
    <path d="M194 288 h88 l-10 -20 h-68z" fill="#b85f48"/><rect x="200" y="288" width="5" height="160" fill="#e9d6b6"/><rect x="271" y="288" width="5" height="160" fill="#e9d6b6"/>
    <rect x="210" y="300" width="56" height="148" rx="4" fill="#5a3826"/>
    <rect class="luz" x="212" y="302" width="52" height="146" rx="3" fill="#ffe9a8"/>
    <g class="saludo"><rect x="244" y="340" width="9" height="28" rx="4.5" fill="#d9a07a"/></g>
    <g class="puerta-hoja"><rect x="212" y="302" width="52" height="146" rx="3" fill="#8a5a3b"/>
      <rect x="219" y="312" width="38" height="50" rx="3" fill="#97674a"/><rect x="219" y="372" width="38" height="66" rx="3" fill="#97674a"/>
      <circle cx="256" cy="380" r="3.5" fill="#f4c04f"/><rect x="230" y="320" width="16" height="8" rx="2" fill="#f4c04f" opacity=".85"/></g>
    <rect x="200" y="446" width="76" height="8" rx="2" fill="#b9a089"/>
    <!-- arbustos -->
    <circle cx="190" cy="440" r="16" fill="#6fa65d"/><circle cx="286" cy="442" r="14" fill="#7fb36b"/><circle cx="352" cy="438" r="18" fill="#6fa65d"/>
    <!-- banqueta y pasto -->
    <rect y="452" width="360" height="40" fill="#d8d2c8"/><rect y="488" width="360" height="6" fill="#c3bcb0"/><rect y="494" width="360" height="190" fill="#a9d18e"/>
    <g fill="#93c278">${Array.from({ length: 14 }, (_, i) => `<path d="M${12 + i * 26} ${540 + (i % 3) * 22} q3 -12 6 0 q3 -10 6 0z"/>`).join("")}</g>
    <g>${[[40,520,"#f4c04f"],[96,560,"#e98a7b"],[150,530,"#fff"],[214,572,"#f4c04f"],[270,526,"#e98a7b"],[326,560,"#fff"],[60,600,"#e98a7b"],[300,610,"#f4c04f"]].map(([x,y,c]) => `<g transform="translate(${x},${y})"><rect x="-1" y="0" width="2" height="12" fill="#5f9a4f"/><circle cx="-3" cy="-1" r="3" fill="${c}"/><circle cx="3" cy="-1" r="3" fill="${c}"/><circle cx="0" cy="-4" r="3" fill="${c}"/><circle cx="0" cy="2" r="3" fill="${c}"/><circle r="2" fill="#c98b2b"/></g>`).join("")}</g>
    <g fill="#c8bfb2">${Array.from({ length: 4 }, (_, i) => `<ellipse cx="${238 - i * 2}" cy="${466 + i * 8}" rx="16" ry="4"/>`).join("")}</g>
    <!-- toc toc -->
    <g font-size="14" font-weight="800" fill="#5a3826" font-family="system-ui">
      <text class="toc toc1" x="178" y="312">toc</text><text class="toc toc2" x="194" y="298">toc</text><text class="toc toc3" x="174" y="286">toc</text></g>
    <!-- pareja -->
    <g class="pareja">
      <g transform="translate(-24,239) scale(1.12)">${persona(comp, "comp", "#d6a07c")}</g>
      <g transform="translate(44,234) scale(1.15)">${persona(sexo, "toca")}</g>
    </g>
  </svg>`;
}

const escena2 = () => `<svg viewBox="0 0 360 680" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Una semilla brota y florece">
  <defs><linearGradient id="cielo2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8ff"/><stop offset="1" stop-color="#f2f9ff"/></linearGradient></defs>
  <rect width="360" height="680" fill="url(#cielo2)"/>
  <g transform="translate(280,100)"><g class="rayos"><g opacity=".4" stroke="#ffcf5c" stroke-width="5" stroke-linecap="round">
    <line x1="0" y1="-30" x2="0" y2="-50"/><line x1="0" y1="30" x2="0" y2="50"/><line x1="-30" y1="0" x2="-50" y2="0"/><line x1="30" y1="0" x2="50" y2="0"/>
    <line x1="-21" y1="-21" x2="-35" y2="-35"/><line x1="21" y1="21" x2="35" y2="35"/><line x1="21" y1="-21" x2="35" y2="-35"/><line x1="-21" y1="21" x2="-35" y2="35"/></g></g>
    <circle r="22" fill="#ffcf5c"/></g>
  <path d="M0 440 q90 -30 180 0 t180 0 V680 H0z" fill="#b6dba0"/>
  <path d="M0 466 q90 -22 180 0 t180 0 V680 H0z" fill="#9ccd84"/>
  <g transform="translate(-105,92) scale(1.9)">
    <ellipse class="tierra-hoyo" cx="150" cy="180" rx="22" ry="6" fill="#8a5a3b"/>
    <ellipse class="semilla" cx="150" cy="178" rx="5" ry="7" fill="#b07a4a"/>
    <rect class="tallo" x="147" y="104" width="6" height="76" rx="3" fill="#4e9a5b"/>
    <path class="hoja-i" d="M147 150 q-30 -4 -34 -24 q24 0 34 24z" fill="#6cbf72"/>
    <path class="hoja-d" d="M153 136 q30 -4 34 -24 q-24 0 -34 24z" fill="#5fb066"/>
    <g class="flor"><g fill="#f29bb0"><circle cx="150" cy="88" r="10"/><circle cx="166" cy="98" r="10"/><circle cx="160" cy="116" r="10"/><circle cx="140" cy="116" r="10"/><circle cx="134" cy="98" r="10"/></g><circle cx="150" cy="104" r="9" fill="#ffcf5c"/></g>
    <g transform="translate(196,96)"><g class="mariposa"><path class="ala" d="M0 0 q14 -14 18 -2 q-6 8 -18 2z" fill="#7aa7e0"/><path class="ala" d="M0 0 q14 14 16 4 q-6 -8 -16 -4z" fill="#9cbfea"/><rect x="-2" y="-4" width="3" height="9" rx="1.5" fill="#33415c"/></g></g>
  </g>
</svg>`;

const casita = (x, y, techo) => `<g transform="translate(${x},${y})">
  <rect x="-20" y="-8" width="40" height="28" rx="2" fill="#f4dcb4"/><path d="M-25 -6 L0 -26 L25 -6z" fill="${techo}"/>
  <rect x="-5" y="4" width="10" height="16" rx="1.5" fill="#8a5a3b"/><rect x="8" y="-2" width="8" height="8" rx="1" fill="#bfe0f2"/><rect x="-16" y="-2" width="8" height="8" rx="1" fill="#bfe0f2"/>
  <circle cx="-24" cy="16" r="6" fill="#7fb36b"/><circle cx="24" cy="17" r="5" fill="#6fa65d"/></g>`;
const pin = (cls, x, y) => `<g transform="translate(${x},${y - 56})"><g class="pin ${cls}"><path d="M0 26 C-12 12 -12 0 0 0 S12 12 0 26z" fill="#2b7a5b"/><circle cx="0" cy="9" r="4" fill="#fff"/></g></g>`;
const escena3 = (sexo, comp) => {
  const ruta = "M66 400 C 90 340, 130 350, 150 300 S 250 360, 280 320 S 270 220, 236 196 S 140 180, 104 140";
  return `<svg viewBox="0 0 360 680" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Una ruta recorre cinco casas">
  <rect width="360" height="680" fill="#eef5e8"/>
  <g fill="#dbe9cf">${[0, 1, 2].map((c) => [0, 1, 2, 3, 4].map((f) => `<rect x="${14 + c * 116}" y="${40 + f * 96}" width="100" height="80" rx="10"/>`).join("")).join("")}</g>
  <g fill="#fff" opacity=".6"><rect x="0" y="122" width="360" height="12"/><rect x="0" y="218" width="360" height="12"/><rect x="0" y="314" width="360" height="12"/><rect x="0" y="410" width="360" height="12"/><rect x="118" y="0" width="12" height="680"/><rect x="234" y="0" width="12" height="680"/></g>
  <circle cx="320" cy="76" r="18" fill="#9fd0f0" opacity=".7"/><circle cx="40" cy="250" r="22" fill="#8cc077" opacity=".7"/>
  <defs><mask id="mascara-ruta"><path class="ruta-mask" d="${ruta}" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/></mask></defs>
  <path d="${ruta}" stroke="#2b7a5b" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="7 7" mask="url(#mascara-ruta)"/>
  ${casita(66, 404, "#c9705a")}${casita(150, 304, "#5b6fa6")}${casita(280, 324, "#c9705a")}${casita(236, 200, "#5b6fa6")}${casita(104, 144, "#c9705a")}
  ${pin("p1", 66, 400)}${pin("p2", 150, 300)}${pin("p3", 280, 320)}${pin("p4", 236, 196)}${pin("p5", 104, 140)}
  <g class="duo"><g transform="translate(105,122) scale(.22)">${persona(comp, "comp", "#d6a07c")}</g><g transform="translate(113,121) scale(.22)">${persona(sexo, "toca")}</g></g>
  <g class="sello"><circle cx="186" cy="250" r="40" fill="#fff" stroke="#2b7a5b" stroke-width="5"/>
    <path d="M168 251 l12 12 25 -27" stroke="#2b7a5b" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
  <g fill="#ffcf5c"><path class="chispa ch1" d="M236 222 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4z"/><path class="chispa ch2" d="M136 230 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z"/><path class="chispa ch3" d="M226 290 l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z"/></g>
</svg>`;
};

// Compañero de clase al fondo, de frente. v = { peinado, pelo, ojos: "abajo"|"abiertos", boca, lentes }
function companero(x, y, r, sexo, piel, ropa, clase, v = {}) {
  const pelo = v.pelo || "#3b2a22", k = r / 10;
  const P = (d) => `<path d="${d}" fill="${pelo}"/>`;
  // los peinados se dibujan con coordenadas para r = 10 y se escalan
  const peinados = sexo === "h" ? [
    P("M-10 -1 q0 -11 10 -11 q10 0 10 11 q-4 -5 -10 -5 q-6 0 -10 5z"),                                  // corto
    P("M-10 0 q-1 -12 11 -12 q10 0 9 10 q-8 -6 -16 -2 q-3 1 -4 4z"),                                     // con raya
    `<g fill="${pelo}">${[[-7,-7],[-3,-10],[2,-10],[7,-7],[-9,-2],[9,-2],[0,-6]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4"/>`).join("")}</g>`, // chino
    P("M-10 1 q-1 -8 3 -10 q-1 4 0 7z M10 1 q1 -8 -3 -10 q1 4 0 7z"),                                   // entradas (canas)
    P("M-9.5 -2 q1 -9.5 9.5 -9.5 q8.5 0 9.5 9.5 q-4 -3 -9.5 -3 q-5.5 0 -9.5 3z"),                       // casquete
  ] : [
    `<circle cx="0" cy="-10.5" r="4.5" fill="${pelo}"/>` + P("M-10.5 3.5 q-2 -16 10.5 -15 q12.5 -1 10.5 15 q-3 -7 -5 -9 q-5.5 3 -11 0 q-2 2.5 -5 9z"), // chongo
    P("M-11 14 q-4 -26 11 -26 q15 0 11 26 q-2 -10 -4 -16 q-7 4 -14 0 q-2 6 -4 16z"),                     // pelo largo suelto
    P("M-11.5 6 q-2 -18 11.5 -18 q13.5 0 11.5 18 q-2 -5 -3 -11 q-8 -3 -17 0 q-1 6 -3 11z"),             // corte bob
    P("M-10.5 2 q-1 -14 10.5 -14 q11.5 0 10.5 14 q-2 -6 -4 -8 q-6 2 -13 0 q-2 2 -4 8z") + `<ellipse cx="12" cy="2" rx="3.5" ry="7" fill="${pelo}"/>`, // cola de caballo
    `<g fill="${pelo}">${[[-9,-6],[-5,-10],[0,-11],[5,-10],[9,-6],[-11,0],[11,0],[-11,6],[11,6]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4.2"/>`).join("")}</g>`, // chino largo
  ];
  const cabello = peinados[(v.peinado || 0) % peinados.length];
  const ojos = v.ojos === "abiertos"
    ? `<circle cx="-3.6" cy="0.5" r="1.3" fill="#2a2a2a"/><circle cx="3.6" cy="0.5" r="1.3" fill="#2a2a2a"/>`
    : `<path d="M-5.2 0.5 q1.8 1.5 3.6 0 M1.6 0.5 q1.8 1.5 3.6 0" stroke="#2a2a2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  const boca = v.boca === "linea" ? `<path d="M-2 5 h4" stroke="#a5604a" stroke-width="1.2" stroke-linecap="round"/>`
    : v.boca === "abierta" ? `<path d="M-2.6 4.4 q2.6 3 5.2 0z" fill="#8c3a2e"/>`
    : `<path d="M-2.6 4.6 q2.6 2.2 5.2 0" stroke="#a5604a" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  const lentes = v.lentes ? `<g stroke="#2a2f36" stroke-width="1" fill="none"><circle cx="-3.6" cy="0.6" r="2.8"/><circle cx="3.6" cy="0.6" r="2.8"/><path d="M-0.8 0.4 h1.6"/></g>` : "";
  const hombros = `<rect x="${x - r * 1.5}" y="${y + r * .8}" width="${r * 3}" height="${r * 2.2}" rx="${r * .9}" fill="${ropa}"/>`;
  const cuello = sexo === "h" ? `<path d="M${x - r * .45} ${y + r * .85} L${x} ${y + r * 1.6} L${x + r * .45} ${y + r * .85}z" fill="#fff"/>` : "";
  return `<g>${hombros}${cuello}<g class="${clase || ""}"><g transform="translate(${x},${y}) scale(${k})">
    ${sexo === "m" && (v.peinado === 1 || v.peinado === 4) ? cabello : ""}<circle r="10" fill="${piel}"/>${sexo === "m" && (v.peinado === 1 || v.peinado === 4) ? "" : cabello}${ojos}${boca}${lentes}</g></g></g>`;
}

// Estudiante de frente, sentado a su mesa, escribiendo
function estudiante(sexo) {
  const h = sexo === "h", piel = "#e7b18a", pelo = "#3b2a22";
  const torso = h
    ? `<path d="M128 446 Q128 362 180 352 Q232 362 232 446z" fill="#2f3e5c"/>
       <path d="M164 354 L180 404 L196 354z" fill="#fff"/><path d="M177 360 h6 l3 32 -6 7 -6 -7z" fill="#8c2f39"/>
       <path d="M164 354 L176 410 M196 354 L184 410" stroke="#24314a" stroke-width="3"/>`
    : `<path d="M130 446 Q130 364 180 354 Q230 364 230 446z" fill="#e98a7b"/>
       <path d="M166 356 Q180 378 194 356" fill="#f6c3b8" stroke="#d9786a" stroke-width="2"/>
       <path d="M140 446 Q140 380 160 366 L162 446z M220 446 Q220 380 200 366 L198 446z" fill="#c96a5c" opacity=".55"/>`;
  const cabeza = h
    ? `<circle cx="152" cy="322" r="6" fill="${piel}"/><circle cx="208" cy="322" r="6" fill="${piel}"/><circle cx="180" cy="318" r="28" fill="${piel}"/>
       <path d="M152 318 q-2 -40 30 -40 q28 0 28 34 q-10 -16 -36 -14 q-14 4 -22 20z" fill="${pelo}"/><path d="M168 292 q14 -6 30 4" stroke="#5a4334" stroke-width="2" fill="none" opacity=".6"/>
       <g stroke="#2a2f36" stroke-width="2" fill="none"><rect x="161" y="313" width="16" height="13" rx="5"/><rect x="183" y="313" width="16" height="13" rx="5"/><path d="M177 318 h6 M161 318 l-8 -2 M199 318 l8 -2"/></g>`
    : `<path d="M148 360 q-10 -82 32 -82 q42 0 32 82 q-8 6 -16 0 q4 -30 -4 -50 q-12 4 -24 0 q-8 20 -4 50 q-8 6 -16 0z" fill="${pelo}"/>
       <circle cx="180" cy="318" r="28" fill="${piel}"/>
       <path d="M152 320 q-4 -42 28 -42 q32 0 28 42 q-6 -18 -12 -24 q-16 6 -32 0 q-6 6 -12 24z" fill="${pelo}"/>
       <path d="M156 296 q24 -18 48 0" stroke="#2b7a5b" stroke-width="4" fill="none" stroke-linecap="round"/>
       <circle cx="153" cy="330" r="2.6" fill="#f4c04f"/><circle cx="207" cy="330" r="2.6" fill="#f4c04f"/>`;
  const cara = `<path d="M166 321 q5 5 10 0 M184 321 q5 5 10 0" stroke="#2a2a2a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="163" cy="331" r="4" fill="#f1907e" opacity=".45"/><circle cx="197" cy="331" r="4" fill="#f1907e" opacity=".45"/>
    <path d="M172 336 q8 6 16 0" stroke="#a5604a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return `<g>
    <rect x="170" y="336" width="20" height="22" fill="${piel}"/>
    ${torso}
    <g class="cabeza-nota">${cabeza}${cara}</g>
  </g>`;
}
function brazosEstudiante(sexo) {
  const h = sexo === "h", piel = "#e7b18a";
  const manga = h ? "#2f3e5c" : "#e07c6d";
  return `<g>
    <path d="M138 372 Q132 410 150 424 L168 426" stroke="${manga}" stroke-width="17" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="170" cy="426" r="8" fill="${piel}"/>
    <g class="mano"><path d="M222 372 Q232 408 220 422 L206 424" stroke="${manga}" stroke-width="17" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="204" cy="424" r="8" fill="${piel}"/>
      <g transform="rotate(28 204 420)"><rect x="202" y="396" width="5" height="28" rx="1.5" fill="#f4c04f"/><path d="M202 424 l2.5 6 2.5 -6z" fill="#3b3b3b"/></g></g>
  </g>`;
}

const escena4 = (sexo, comp) => {
  const nube = "M150 230 q-30 0 -30 -30 q0 -26 28 -30 q4 -36 44 -38 q24 -30 62 -14 q36 -10 52 22 q36 6 30 44 q16 28 -12 46 q-10 22 -40 18 z";
  const pieles = ["#e7b18a", "#c98e66", "#f0c8a6", "#a8714f", "#dca582", "#b98260", "#eec2a0"];
  const ropaH = ["#2f3e5c", "#3c4a64", "#4a5568"], ropaM = ["#8fc4a8", "#e98a7b", "#b7a3d9", "#f2c46d"];
  const N = "#2a1f1a", C = "#3b2a22", CL = "#7a5236", G = "#b9b4ad";
  const filaA = [
    [30, "m", { peinado: 1, pelo: N, ojos: "abiertos" }],
    [72, "h", { peinado: 3, pelo: G, lentes: true, boca: "linea" }],
    [114, "m", { peinado: 0, pelo: CL }],
    [158, "h", { peinado: 2, pelo: N, ojos: "abiertos", boca: "abierta" }],
    [202, "m", { peinado: 3, pelo: C, lentes: true }],
    [246, "h", { peinado: 1, pelo: CL, ojos: "abiertos" }],
    [290, "m", { peinado: 4, pelo: N, boca: "abierta" }],
    [332, "h", { peinado: 4, pelo: C, boca: "linea" }],
  ].map(([x, sx, v], i) => companero(x, 222, 9, sx, pieles[i % 7], sx === "h" ? ropaH[i % 3] : ropaM[i % 4], i === 5 ? "atento" : "", v)).join("");
  const filaB = [
    [36, "h", { peinado: 0, pelo: N, lentes: true }],
    [92, "m", { peinado: 2, pelo: CL, ojos: "abiertos" }],
    [268, "h", { peinado: 2, pelo: C, boca: "abierta" }],
    [324, "m", { peinado: 1, pelo: G, lentes: true, boca: "linea" }],
  ].map(([x, sx, v], i) => companero(x, 266, 12, sx, pieles[(i + 3) % 7], sx === "h" ? ropaH[(i + 1) % 3] : ropaM[(i + 2) % 4], i === 0 ? "atento atento2" : i === 3 ? "atento" : "", v)).join("");
  return `<svg viewBox="0 0 360 680" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Un estudiante toma notas en el Salón del Reino, con sus compañeros detrás">
  <defs>
    <linearGradient id="pared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c5a8c"/><stop offset="1" stop-color="#3f73a8"/></linearGradient>
    <clipPath id="nube-recorte"><path d="${nube}"/></clipPath>
  </defs>
  <!-- techo de plafón con lámparas -->
  <rect width="360" height="60" fill="#f4f4f1"/>
  <g stroke="#dcdcd6" stroke-width="1.5">${[40, 80, 120, 160, 200, 240, 280, 320].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="60"/>`).join("")}<line x1="0" y1="20" x2="360" y2="20"/><line x1="0" y1="40" x2="360" y2="40"/></g>
  <rect x="44" y="22" width="72" height="16" rx="2" fill="#fffef6" stroke="#e8e6da"/><rect x="244" y="22" width="72" height="16" rx="2" fill="#fffef6" stroke="#e8e6da"/>
  <!-- franja azul oscuro con moldura de madera -->
  <rect x="0" y="60" width="360" height="30" fill="#6f93c2"/><rect x="0" y="80" width="360" height="5" fill="#7a4e33"/>
  <!-- pared azul claro -->
  <rect x="0" y="90" width="360" height="152" fill="#b4cbe6"/>
  <!-- pantallas y pizarrón -->
  <g><rect x="18" y="112" width="92" height="52" rx="3" fill="#1f2328"/><g stroke="#cfd6df" stroke-width="2" stroke-linecap="round" opacity=".85"><line x1="40" y1="132" x2="88" y2="132"/><line x1="44" y1="140" x2="84" y2="140"/><line x1="54" y1="148" x2="74" y2="148"/></g></g>
  <g><rect x="250" y="112" width="92" height="52" rx="3" fill="#1f2328"/><g stroke="#cfd6df" stroke-width="2" stroke-linecap="round" opacity=".85"><line x1="272" y1="132" x2="320" y2="132"/><line x1="276" y1="140" x2="316" y2="140"/><line x1="286" y1="148" x2="306" y2="148"/></g></g>
  <rect x="136" y="116" width="88" height="66" rx="3" fill="#eef5ef" stroke="#c9d3cc" stroke-width="2"/>
  <g stroke-width="2" stroke-linecap="round" fill="none"><path d="M144 130 h30" stroke="#2b7a5b"/><path d="M144 140 h22 M170 140 h12" stroke="#c9705a"/><path d="M144 150 h26" stroke="#2b7a5b"/><path d="M144 162 h34" stroke="#5b6fa6"/><path d="M188 130 h26 M190 138 h18" stroke="#c9705a"/></g>
  <!-- piso de loseta claro -->
  <rect x="0" y="242" width="360" height="440" fill="#ecdfc6"/>
  <g stroke="#dccdb0" stroke-width="1.5">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<line x1="0" y1="${330 + k * 44}" x2="360" y2="${330 + k * 44}"/>`).join("")}${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<line x1="${k * 45}" y1="242" x2="${k * 45}" y2="680"/>`).join("")}</g>
  <!-- compañeros al fondo, en sus mesas -->
  <g fill="#3a3f46">${[30,72,114,158,202,246,290,332].map((x) => `<rect x="${x - 13}" y="214" width="26" height="22" rx="5"/>`).join("")}</g>
  ${filaA}<rect x="0" y="240" width="360" height="10" rx="2" fill="#f5f5f2"/><rect x="0" y="250" width="360" height="4" fill="#d9dbd6"/>
  <g>${[[52,"#f3c2c8"],[136,"#9aa3ad"],[224,"#f7d9b8"],[312,"#9aa3ad"]].map(([x, c]) => `<rect x="${x}" y="226" width="7" height="16" rx="2" fill="${c}"/><rect x="${x}" y="224" width="7" height="4" rx="1" fill="#6b7280"/>`).join("")}
    <rect x="90" y="234" width="16" height="7" rx="1" fill="#2a2f36"/><rect x="262" y="234" width="16" height="7" rx="1" fill="#2a2f36"/></g>
  <g fill="#3a3f46">${[36,92,268,324].map((x) => `<rect x="${x - 17}" y="256" width="34" height="28" rx="6"/>`).join("")}</g>
  ${filaB}<rect x="0" y="292" width="360" height="13" rx="2" fill="#f7f7f4"/><rect x="0" y="305" width="360" height="5" fill="#d9dbd6"/>
  <g>${[[62,"#9aa3ad"],[300,"#f3c2c8"]].map(([x, c]) => `<rect x="${x}" y="272" width="9" height="22" rx="3" fill="${c}"/><rect x="${x}" y="269" width="9" height="5" rx="1.5" fill="#6b7280"/>`).join("")}
    <rect x="112" y="284" width="22" height="9" rx="1.5" fill="#2a2f36"/></g>
  <!-- estudiante, con su silla gris detrás -->
  <rect x="134" y="330" width="92" height="70" rx="12" fill="#3a3f46"/>
  ${estudiante(sexo)}
  <!-- su mesa: Biblia abierta y cuaderno -->
  <path d="M66 418 L294 418 L304 436 L56 436z" fill="#f7f7f4"/><rect x="56" y="436" width="248" height="10" fill="#e3e5e0"/>
  <rect x="70" y="446" width="8" height="90" fill="#9aa3ad"/><rect x="282" y="446" width="8" height="90" fill="#9aa3ad"/>
  <rect x="276" y="384" width="16" height="38" rx="4" fill="#f3c2c8"/><rect x="276" y="378" width="16" height="9" rx="2" fill="#6b7280"/><rect x="279" y="392" width="10" height="3" rx="1" fill="#fff" opacity=".6"/>
  <path d="M84 404 L170 400 L170 432 L78 434z" fill="#3a3f46"/>
  <path d="M90 402 L128 400 L128 428 L86 430z" fill="#fffdf6"/><path d="M128 400 L166 398 L166 426 L128 428z" fill="#fbf7ec"/>
  <line x1="128" y1="400" x2="128" y2="428" stroke="#d6ccb6" stroke-width="2"/>
  <g stroke="#b8b0a0" stroke-width="1.6" stroke-linecap="round"><line x1="94" y1="408" x2="122" y2="407"/><line x1="94" y1="414" x2="124" y2="413"/><line x1="93" y1="420" x2="120" y2="419"/>
    <line x1="134" y1="406" x2="162" y2="405"/><line x1="134" y1="412" x2="160" y2="411"/><line x1="134" y1="418" x2="162" y2="417"/></g>
  <path d="M146 426 l3 16 3 -16z" fill="#8c2f39"/>
  <path d="M184 402 L262 404 L270 432 L184 430z" fill="#fffdf6" stroke="#e1d7c2"/>
  <g stroke="#5b6fa6" stroke-width="2" stroke-linecap="round">
    <line class="renglon r1" x1="190" y1="410" x2="250" y2="411"/><line class="renglon r2" x1="190" y1="416" x2="256" y2="417"/>
    <line class="renglon r3" x1="190" y1="422" x2="258" y2="423"/><line class="renglon r4" x1="190" y1="427" x2="236" y2="427"/></g>
  ${brazosEstudiante(sexo)}
  <!-- lo que se imagina: la visita con su compañero -->
  <circle class="burbuja b1" cx="208" cy="282" r="5" fill="#fff"/>
  <circle class="burbuja b2" cx="220" cy="258" r="8" fill="#fff"/>
  <circle class="burbuja b3" cx="234" cy="228" r="11" fill="#fff"/>
  <g transform="translate(-6,-62)"><g class="nube-idea">
    <path d="${nube}" fill="#fff" stroke="#dfe7f1" stroke-width="3"/>
    <g clip-path="url(#nube-recorte)">
      <rect x="110" y="90" width="250" height="160" fill="#fff4dc"/>
      <rect x="110" y="206" width="250" height="40" fill="#cde3c3"/>
      <g transform="translate(250,150)"><rect x="0" y="0" width="70" height="58" fill="#f4dcb4"/><path d="M-8 2 L35 -26 L78 2z" fill="#c9705a"/>
        <rect x="24" y="22" width="22" height="36" rx="2" fill="#5a3826"/><rect x="25" y="23" width="20" height="35" fill="#ffe9a8"/>
        <rect class="puerta-idea" x="25" y="23" width="20" height="35" rx="1" fill="#8a5a3b"/><rect x="52" y="14" width="12" height="12" rx="1" fill="#bfe0f2"/></g>
      <g class="duo-idea"><g transform="translate(199,155) scale(.28)">${persona(comp, "comp", "#d6a07c")}</g><g transform="translate(214,155) scale(.28)">${persona(sexo, "comp")}</g></g>
    </g>
  </g></g>
</svg>`;
};

const escena5 = (sexo, comp) => {
  const otro = sexo === "h" ? "m" : "h";
  const edificio = (x, w, h, c) => `<g><rect x="${x}" y="${420 - h}" width="${w}" height="${h}" fill="${c}"/>${Array.from({ length: Math.floor((h - 30) / 34) }, (_, r) =>
    Array.from({ length: Math.floor(w / 26) }, (_, k) => `<rect x="${x + 10 + k * 26}" y="${430 - h + r * 34}" width="14" height="18" rx="2" fill="#fff" opacity=".55"/>`).join("")).join("")}</g>`;
  // portadas de ejemplo, sin títulos ni imágenes reales: paisaje con una persona, una familia y el mar
  const portada = (modelo, x, y, f) => {
    const fondo = [
      `<rect width="21" height="22" fill="#f3efe4"/><path d="M0 14 q6 -6 11 -2 t10 -3 v13 h-21z" fill="#b9c79a"/><path d="M3 6 q5 -4 9 0 t8 -1" stroke="#c9d3b0" stroke-width="2" fill="none"/>
       <circle cx="10.5" cy="8" r="1.6" fill="#8a5a3b"/><rect x="9.6" y="9.4" width="1.8" height="5" rx=".8" fill="#5b6472"/><rect x="4" y="17.5" width="13" height="1.6" rx=".8" fill="#9aa3ad"/>`,
      `<rect width="21" height="22" fill="#f6c88f"/><rect width="21" height="9" fill="#bfe0f2"/><path d="M0 9 q10 -4 21 0 v4 h-21z" fill="#9ccd84"/>
       <circle cx="7" cy="10" r="2" fill="#c98e66"/><path d="M4.6 12 h4.8 l1 8 h-6.8z" fill="#e8687a"/><circle cx="13.5" cy="9.6" r="2.1" fill="#e7b18a"/><path d="M11 11.8 h5 l1.2 8.2 h-7.4z" fill="#fff"/>
       <rect x="13" y="1.5" width="6.5" height="1.6" rx=".8" fill="#5b6fa6" opacity=".8"/>`,
      `<rect width="21" height="22" fill="#7fc0e8"/><ellipse cx="7" cy="5" rx="5" ry="2" fill="#fff" opacity=".9"/><rect y="10" width="21" height="12" fill="#2f8f88"/>
       <path d="M0 13 q5 -2 10 0 t11 0" stroke="#5fb3a8" stroke-width="1.4" fill="none"/><ellipse cx="11" cy="17" rx="4" ry="2.4" fill="#6b8f4e"/><circle cx="15.5" cy="16.4" r="1.2" fill="#6b8f4e"/>`,
    ][modelo];
    return `<g class="folleto ${f}"><g transform="translate(${x},${y})">${fondo}<rect width="21" height="22" fill="none" stroke="#fff" stroke-width="1"/></g></g>`;
  };
  const folletos = [[0,197,366,"f1"],[0,222,366,"f2"],[1,197,394,"f3"],[1,222,394,"f4"],[2,197,422,"f5"],[2,222,422,"f6"]]
    .map(([m, x, y, f]) => portada(m, x, y, f)).join("");
  return `<svg viewBox="0 0 360 680" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Dos publicadores junto a un exhibidor ofrecen una publicación a quien pasa">
  <defs><linearGradient id="cielo5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8ff"/><stop offset="1" stop-color="#f4faff"/></linearGradient></defs>
  <rect width="360" height="680" fill="url(#cielo5)"/>
  <circle cx="292" cy="92" r="30" fill="#ffd27a" opacity=".9"/>
  <g class="nube" opacity=".9"><ellipse cx="60" cy="80" rx="34" ry="12" fill="#fff"/><ellipse cx="80" cy="72" rx="20" ry="12" fill="#fff"/></g>
  <g class="pajaro"><path d="M0 130 q6 -6 12 0 q6 -6 12 0" stroke="#5b6472" stroke-width="2" fill="none"/></g>
  <g class="pajaro pajaro2"><path d="M0 160 q5 -5 10 0 q5 -5 10 0" stroke="#5b6472" stroke-width="2" fill="none"/></g>
  <!-- edificios de la plaza -->
  ${edificio(0, 84, 210, "#f2c9b0")}${edificio(84, 70, 160, "#bcd3ea")}${edificio(154, 96, 240, "#f4dcb4")}${edificio(250, 60, 180, "#c9dcc0")}${edificio(310, 60, 220, "#e8c1c6")}
  <!-- árboles y piso de la plaza -->
  <rect x="0" y="420" width="360" height="260" fill="#ece4d6"/>
  <g stroke="#ddd2c0" stroke-width="2">${Array.from({ length: 7 }, (_, k) => `<line x1="0" y1="${452 + k * 34}" x2="360" y2="${452 + k * 34}"/>`).join("")}${Array.from({ length: 9 }, (_, k) => `<line x1="${k * 45}" y1="420" x2="${k * 45 - 30}" y2="680"/>`).join("")}</g>
  <rect x="20" y="370" width="10" height="64" rx="4" fill="#8a5a3b"/><circle cx="25" cy="360" r="30" fill="#7fb36b"/><circle cx="8" cy="378" r="18" fill="#6fa65d"/>
  <rect x="330" y="300" width="6" height="130" fill="#3a3f46"/><path d="M322 300 h22 l-4 -14 h-14z" fill="#3a3f46"/><circle cx="333" cy="306" r="5" fill="#ffe9a8"/>
  <g><ellipse cx="70" cy="556" rx="34" ry="10" fill="#c9a27e"/><rect x="40" y="530" width="60" height="26" rx="6" fill="#d8b48e"/><circle cx="56" cy="522" r="16" fill="#7fb36b"/><circle cx="80" cy="518" r="18" fill="#6fa65d"/><circle cx="70" cy="510" r="6" fill="#e98a7b"/></g>
  <g><ellipse cx="300" cy="606" rx="34" ry="10" fill="#c9a27e"/><rect x="270" y="580" width="60" height="26" rx="6" fill="#d8b48e"/><circle cx="286" cy="572" r="16" fill="#6fa65d"/><circle cx="310" cy="568" r="18" fill="#7fb36b"/><circle cx="298" cy="560" r="6" fill="#f4c04f"/></g>
  <g fill="#9aa3ad">${[[150,520],[176,532],[206,512]].map(([x, y]) => `<g transform="translate(${x},${y})"><ellipse cx="0" cy="0" rx="9" ry="6"/><circle cx="8" cy="-5" r="4"/><path d="M11 -5 l4 1 -4 1z" fill="#e0a83d"/><path d="M-9 0 l-6 -3 0 6z"/></g>`).join("")}</g>
  <!-- banca -->
  <rect x="40" y="430" width="70" height="8" rx="2" fill="#8a5a3b"/><rect x="40" y="414" width="70" height="7" rx="2" fill="#8a5a3b"/><rect x="46" y="438" width="5" height="20" fill="#3a3f46"/><rect x="99" y="438" width="5" height="20" fill="#3a3f46"/>
  <!-- exhibidor -->
  <g class="carrito"><g transform="rotate(4 230 462)">
    <!-- carretilla (atrás): tubo, caja y rueda -->
    <path d="M250 300 L256 452" stroke="#9aa3ad" stroke-width="4" stroke-linecap="round"/>
    <rect x="240" y="404" width="20" height="28" rx="2" fill="#2e3135"/>
    <g class="rueda"><circle cx="254" cy="454" r="10" fill="#26292d"/><circle cx="254" cy="454" r="3.5" fill="#9aa3ad"/><line x1="254" y1="445" x2="254" y2="463" stroke="#6b7280" stroke-width="2"/></g>
    <!-- cartel de arriba (sin texto ni logotipos) -->
    <rect x="195" y="286" width="50" height="78" rx="1.5" fill="#eef0f2" stroke="#3a3d42" stroke-width="1.5"/>
    <rect x="205" y="293" width="30" height="5" fill="#5f7a78"/><rect x="203" y="301" width="34" height="5" fill="#5f7a78"/><rect x="201" y="309" width="38" height="5" fill="#8fa6b8"/>
    <circle cx="220" cy="334" r="14" fill="#e6dccd"/>
    <circle cx="213.5" cy="329" r="3" fill="#3b2a22"/><circle cx="214" cy="330" r="2.4" fill="#e7b18a"/><path d="M209.5 334 q4.5 -3 9 0 v6 h-9z" fill="#7fa7cf"/>
    <circle cx="226.5" cy="329" r="2.4" fill="#c98e66"/><path d="M226 326.6 q3 -1 3 2" fill="#2a1f1a"/><path d="M222 334 q4.5 -3 9 0 v6 h-9z" fill="#f2c46d"/>
    <path d="M214 340 l6 -2 6 2 v4 l-6 -2 -6 2z" fill="#fff" stroke="#c9c2b2" stroke-width=".6"/>
    <rect x="195" y="352" width="50" height="12" fill="#3b6cc4"/><rect x="199" y="355.5" width="28" height="5" rx="1" fill="#fff"/>
    <g fill="#111"><rect x="232" y="353.5" width="9" height="9" fill="#fff"/><rect x="233" y="354.5" width="3" height="3"/><rect x="237" y="354.5" width="3" height="3"/><rect x="233" y="358.5" width="3" height="3"/><rect x="237.5" y="359" width="1.5" height="1.5"/></g>
    <!-- cuerpo con tres bolsas -->
    <rect x="191" y="362" width="58" height="92" rx="2" fill="#3a3d42"/>
    ${folletos}
    ${[384, 412, 440].map((y) => `<rect x="190" y="${y}" width="60" height="9" rx="1.5" fill="#2e3135"/><rect x="186" y="${y - 22}" width="5" height="30" rx="1.5" fill="#2e3135"/>`).join("")}
    <!-- asa de abajo -->
    <path d="M200 454 v8 h32 v-8" stroke="#9aa3ad" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </g></g>
  <!-- pareja de publicadores -->
  <g class="pareja5">
    <g transform="translate(-122,160) scale(1.55)">${persona(comp, "comp", "#d6a07c")}</g>
    <g transform="translate(-66,158) scale(1.58)">${persona(sexo, "comp2")}</g>
  </g>
  <!-- quien pasa (mirando a la izquierda) -->
  <g class="pasa tarde"><g transform="translate(500,158) scale(-1.58,1.58)">${persona(otro, "pasa", "#b98260")}</g></g>
  <!-- folleto que se entrega -->
  <g transform="translate(224,394) rotate(4)"><g class="entrega"><rect width="21" height="22" fill="#f6c88f"/><rect width="21" height="9" fill="#bfe0f2"/><path d="M0 9 q10 -4 21 0 v4 h-21z" fill="#9ccd84"/><circle cx="7" cy="10" r="2" fill="#c98e66"/><path d="M4.6 12 h4.8 l1 8 h-6.8z" fill="#e8687a"/><circle cx="13.5" cy="9.6" r="2.1" fill="#e7b18a"/><path d="M11 11.8 h5 l1.2 8.2 h-7.4z" fill="#fff"/><rect width="21" height="22" fill="none" stroke="#fff" stroke-width="1"/></g></g>
</svg>`;
};


export const RETRASO = { 1: 4.6, 2: 3.6, 3: 4.0, 4: 5.2, 5: 4.8 };

// Devuelve el dibujo de la animación n (1 a 5). El compañero es del mismo sexo que quien informa.
export function escenaSvg(n: number, sexo: "h" | "m"): string {
  const comp = sexo;
  if (n === 1) return escena1(sexo, comp);
  if (n === 2) return escena2();
  if (n === 3) return escena3(sexo, comp);
  if (n === 4) return escena4(sexo, comp);
  return escena5(sexo, comp);
}
