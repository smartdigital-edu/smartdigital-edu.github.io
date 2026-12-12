/* Original Kiddora paint artwork. */
export function paintTubeSvg(hex) { return `<svg viewBox="0 0 90 180" aria-hidden="true"><path d="M21 20V5h48v15" fill="none" stroke="#a1998b" stroke-width="4"/><path d="M11 20h68l-6 43H17z" fill="#625e59"/><path d="M16 53h58v96q-2 10-14 11H30q-12-1-14-11z" fill="#fff"/><path d="M19 69h52v72q-3 9-13 9H32q-10 0-13-9z" fill="${hex}"/><path d="M25 21h40l-3 35H28z" fill="#514e49"/><path d="M28 159h34v15H28z" fill="#413d36"/><path d="M20 145q2 13 16 13h18q14 0 16-13" fill="none" stroke="#fff" stroke-width="6"/></svg>`; }
export function paintSplashSvg(hex) { return `<svg viewBox="0 0 90 75" aria-hidden="true"><path d="M17 35Q8 22 28 21Q30 8 42 16Q54 7 61 22Q78 22 70 37Q86 49 67 52Q67 69 51 60Q35 72 27 56Q10 59 17 45Q5 42 17 35Z" fill="${hex}"/></svg>`; }

export function paintCan(c) {
  return `<svg class="match-colour-paint-can" viewBox="0 0 150 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <defs><linearGradient id="metal-${c.en}" x1="0" x2="1"><stop stop-color="#777f8b"/><stop offset=".18" stop-color="#f8fbfc"/><stop offset=".48" stop-color="#a7aeb8"/><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#66707c"/></linearGradient><linearGradient id="paint-${c.en}" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="${c.hex}"/><stop offset="1" stop-color="${c.hex}"/></linearGradient></defs>
                    <ellipse cx="75" cy="132" rx="51" ry="7" fill="#192338" opacity=".2"/>
                    <path d="M26 35 Q75 21 124 35 L116 120 Q75 135 34 120Z" fill="url(#metal-${c.en})" stroke="#535a64" stroke-width="2"/>
                    <path d="M34 84 Q75 94 116 84 M34 116 Q75 127 116 116" fill="none" stroke="#626b77" opacity=".65" stroke-width="2"/>
                    <path d="M30 48 C22 87 37 115 60 119 M120 48 C128 87 113 115 90 119" fill="none" stroke="#504b43" stroke-width="5" stroke-linecap="round"/>
                    <path d="M30 48 C22 87 37 115 60 119 M120 48 C128 87 113 115 90 119" fill="none" stroke="#e8e6df" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="29" cy="49" r="5" fill="#929aa1" stroke="#3c434a" stroke-width="2"/><circle cx="121" cy="49" r="5" fill="#929aa1" stroke="#3c434a" stroke-width="2"/>
                    <path d="M58 112 Q75 116 92 112 L94 122 Q75 128 56 122Z" fill="#d59446" stroke="#8a512d" stroke-width="2"/>
                    <path d="M25 36 Q75 12 125 36 L121 57 Q118 65 113 57 L109 55 L107 74 Q104 82 99 75 L94 55 Q90 47 86 54 L84 67 Q81 76 76 68 L74 53 Q70 45 65 54 L63 61 Q60 71 55 63 L51 49 Q46 44 42 52 L39 66 Q35 76 30 68Z" fill="url(#paint-${c.en})" stroke="${c.hex}" stroke-width="2"/>
                    <ellipse cx="75" cy="35" rx="50" ry="15" fill="${c.hex}" stroke="#3d4751" stroke-width="3"/><ellipse cx="75" cy="34" rx="40" ry="9" fill="#151d2a" opacity=".55"/><path d="M39 31 Q75 16 111 31" fill="none" stroke="white" opacity=".55" stroke-width="3" stroke-linecap="round"/>
                    <ellipse cx="20" cy="127" rx="8" ry="3" fill="${c.hex}"/><ellipse cx="129" cy="132" rx="7" ry="3" fill="${c.hex}"/>
                </svg>`;
}
