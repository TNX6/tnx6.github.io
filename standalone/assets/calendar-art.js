// Cover illustrations for the programme. All essential information is in the page text.
function broadcastArt() {
  return `<svg class="program-art broadcast-art" viewBox="0 0 420 300" direction="ltr" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="air-rim" x2=".7" y2="1">
        <stop stop-color="#ffe4c2"/><stop offset=".17" stop-color="#be8e91"/><stop offset=".42" stop-color="#5b4150"/>
        <stop offset=".67" stop-color="#342838"/><stop offset=".87" stop-color="#906663"/><stop offset="1" stop-color="#fbc783"/>
      </linearGradient>
      <linearGradient id="air-depth" x2="1" y2=".15">
        <stop stop-color="#ffbd80"/><stop offset=".06" stop-color="#71364a"/><stop offset=".28" stop-color="#2e1d2b"/>
        <stop offset=".88" stop-color="#4b3440"/><stop offset=".96" stop-color="#da864f"/><stop offset="1" stop-color="#6b3650"/>
      </linearGradient>
      <linearGradient id="air-glass" x1="0" y1="0" x2="1" y2=".66">
        <stop stop-color="#75293f"/><stop offset=".37" stop-color="#231523"/><stop offset=".65" stop-color="#130f1d"/>
        <stop offset="1" stop-color="#532939"/>
      </linearGradient>
      <linearGradient id="air-trace">
        <stop stop-color="#ff4569" stop-opacity="0"/><stop offset=".26" stop-color="#fc5273"/>
        <stop offset=".75" stop-color="#ffae72"/><stop offset="1" stop-color="#ffbf7c" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="air-crop"><rect x="66" y="62" width="284" height="172" rx="16"/></clipPath>
      <pattern id="air-pixels" width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="1.5" r=".85" fill="#ffdfc4" opacity=".15"/>
      </pattern>
      <filter id="air-blur" x="-.45" y="-.6" width="1.9" height="2.2"><feGaussianBlur stdDeviation="10"/></filter>
      <path id="air-spark" d="M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12Z" fill="#ffd699"/>
    </defs>
    <g fill="none" stroke="url(#air-trace)" transform="rotate(-21 210 145)">
      <ellipse cx="210" cy="145" rx="255" ry="85" opacity=".52"/>
      <ellipse cx="210" cy="145" rx="275" ry="106" opacity=".22"/>
    </g>
    <g transform="rotate(-9 210 150) translate(8 0) skewX(-3)">
      <rect x="62" y="76" width="312" height="193" rx="29" opacity=".78" fill="#06030d" filter="url(#air-blur)"/>
      <rect x="60" y="60" width="311" height="201" rx="27" fill="url(#air-depth)" stroke="#ff906855"/>
      <rect x="53" y="49" width="310" height="199" rx="26" fill="#211924" stroke="url(#air-rim)" stroke-width="4"/>
      <rect x="64" y="60" width="288" height="176" rx="17" fill="#0c0910" stroke="#665363" stroke-width="2"/>
      <g clip-path="url(#air-crop)">
        <rect x="66" y="62" width="284" height="172" fill="url(#air-glass)"/>
        <rect x="66" y="62" width="284" height="172" fill="url(#air-pixels)"/>
        <path d="M60 145L285 55H197L48 99ZM230 254L375 142V107L175 253Z" fill="#ffbf7610"/>
        <path d="M27 175L290 45M129 260L370 147" stroke="#ff4364" stroke-width="12" filter="url(#air-blur)" opacity=".55"/>
        <path d="M28 174L283 46M90 188L392 27M150 248L361 150" stroke="url(#air-trace)" stroke-width="2"/>
        <path d="M51 164L308 30M125 252L373 129M151 257L382 146" stroke="url(#air-trace)" opacity=".5"/>
        <g font-family="Tomorrow,sans-serif" font-size="62" font-style="italic" font-weight="900" letter-spacing="-3" text-anchor="middle">
          <text x="207" y="177" fill="#090610" stroke="#0d0914" stroke-width="7">TNX6</text>
          <text x="207" y="171" fill="#fff9ef">TNX<tspan fill="#ffca69">6</tspan></text>
        </g>
        <path d="M64 66L65 188L225 60Z" fill="#ffffff08"/>
        <rect x="82" y="78" width="68" height="25" rx="6" fill="#ed364e"/>
        <circle cx="95" cy="90.5" r="4" fill="#fff"/>
        <text x="105" y="96.5" font-size="16" font-weight="750" font-family="Rubik,sans-serif" fill="white">LIVE</text>
        <g fill="#fff7e9" opacity=".88">
          <rect x="89" y="207" width="15" height="5" rx="2.5"/>
          <rect x="111" y="207" width="53" height="5" rx="2.5" opacity=".38"/>
          <rect x="171" y="207" width="28" height="5" rx="2.5" opacity=".2"/>
        </g>
        <g fill="#ffca69" transform="translate(277 203)">
          ${[11,22,14,29,18,25,9].map((h,i)=>`<rect x="${i*8}" y="${-h/2}" width="4.5" height="${h}" rx="2" class="signal-band"/>`).join('')}
        </g>
      </g>
      <path d="M78 50H278" stroke="#fff4cf" stroke-width="1.5" opacity=".73"/>
      <path d="M201 241H215" stroke="#ffbc82" stroke-width="2.4" stroke-linecap="round"/>
    </g>
    <use href="#air-spark" transform="translate(45 70)"/>
    <use href="#air-spark" transform="translate(378 221) scale(.95)"/>
    <use href="#air-spark" transform="translate(395 201) scale(.48)"/>
    <circle cx="25" cy="144" r="3" fill="#f67877"/>
    <circle cx="383" cy="59" r="2.6" fill="#ffcb84"/>
  </svg>`;
}

function calendarArt(date,year) {
  const d = new Date(date+'T00:00:00Z');
  const number = d.getUTCDate();
  const month = months[d.getUTCMonth()]+(year?' '+year:'');
  return `<svg aria-hidden="true" focusable="false" class="program-art" viewBox="0 0 420 300" direction="ltr">
    <defs>
      <linearGradient id="cover-edge" x2=".22" y2="1">
        <stop stop-color="#6b3918"/><stop offset=".46" stop-color="#ad6b1d"/>
        <stop offset=".86" stop-color="#74421b"/><stop offset="1" stop-color="#d9973e"/>
      </linearGradient>
      <linearGradient id="cover-gold" x1=".06" y1="0" x2=".88" y2=".84">
        <stop stop-color="#fff2a8"/><stop offset=".35" stop-color="#ffd574"/>
        <stop offset=".66" stop-color="#ffb93f"/><stop offset="1" stop-color="#e49221"/>
      </linearGradient>
      <linearGradient id="cover-sheet" x1=".08" x2=".73" y2=".96">
        <stop stop-color="#f8e7c5"/><stop offset=".09" stop-color="#fffdf5"/>
        <stop offset=".56" stop-color="#fffaf0"/><stop offset="1" stop-color="#eddec6"/>
      </linearGradient>
      <linearGradient id="cover-rings" x1="0" y1="0" x2="1" y2=".17">
        <stop stop-color="#292631"/><stop offset=".15" stop-color="#fff7de"/>
        <stop offset=".32" stop-color="#c4c0bf"/><stop offset=".56" stop-color="#716a66"/>
        <stop offset=".78" stop-color="#252229"/><stop offset="1" stop-color="#61514b"/>
      </linearGradient>
      <linearGradient id="cover-seam" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#844d194f"/><stop offset="1" stop-color="#a8815000"/>
      </linearGradient>
      <linearGradient id="cover-flip" x1="0" y1="0" x2=".77" y2=".79">
        <stop stop-color="#b3a58d"/><stop offset=".58" stop-color="#fffdf5"/><stop offset="1" stop-color="#f6ebd2"/>
      </linearGradient>
      <linearGradient id="cover-trail">
        <stop stop-color="#f3ad3300"/><stop offset=".25" stop-color="#fbbf53"/>
        <stop offset=".66" stop-color="#ffe4aa"/><stop offset="1" stop-color="#ffc96500"/>
      </linearGradient>
      <filter id="cover-soft" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="cover-blur" x="-.3" y="-.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="2.2"/></filter>
      <g id="cover-binding">
        <ellipse cx="1" cy="65" rx="10" ry="7.4" fill="#ffe3a0"/>
        <ellipse cx="1" cy="64" rx="9.6" ry="7.1" fill="#39211a"/>
        <rect x="-4" y="34" width="15" height="34" rx="7.5" fill="#713a0f" opacity=".55" filter="url(#cover-blur)"/>
        <rect x="-7" y="26" width="14" height="40" rx="7" fill="url(#cover-rings)" stroke="#322927" stroke-width="1.2"/>
        <path d="M-5 35 Q-5 26 3 29" fill="none" stroke="#fffbe3" stroke-width="2.3" stroke-linecap="round"/>
      </g>
      <path id="cover-spark" d="M0 -14 Q1 -1 11 0 Q1 1 0 14 Q-1 1 -11 0 Q-1 -1 0 -14Z" fill="#ffe4a2"/>
    </defs>
    <g transform="rotate(-20 210 150)" stroke="url(#cover-trail)" fill="none">
      <ellipse cx="210" cy="154" rx="231" ry="64" opacity=".42" stroke-width="1.3"/>
      <ellipse cx="210" cy="154" rx="250" ry="82" opacity=".22"/>
      <ellipse cx="210" cy="154" rx="274" ry="104" opacity=".12"/>
    </g>
    <g transform="rotate(-11 210 150) skewX(-4) translate(10)">
      <rect x="123" y="65" width="212" height="210" rx="24" fill="#060408" opacity=".67" filter="url(#cover-soft)"/>
      <rect x="116" y="57" width="203" height="210" rx="21" fill="url(#cover-edge)" stroke="#ffcd7466"/>
      <rect x="110" y="50" width="205" height="210" rx="21" fill="url(#cover-gold)" stroke="#f4a33c"/>
      <g fill="#dac6a4" stroke="#a89270" stroke-width="1.2">
        <rect x="110" y="84" width="201" height="170" rx="17"/>
        <rect x="109" y="82" width="201" height="168" rx="17" fill="#f5e7be"/>
        <rect x="108" y="79" width="201" height="167" rx="17" fill="#fff3db"/>
      </g>
      <path d="M106 87H308V209L274 242H123Q106 242 106 225Z" fill="url(#cover-sheet)" stroke="#fff7dd"/>
      <path d="M272 242L308 209Q275 209 272 242" fill="#48341f" opacity=".37" filter="url(#cover-blur)"/>
      <path d="M271 242Q278 240 277 224Q276 212 290 213Q304 215 308 207Q302 223 271 242" fill="url(#cover-flip)" stroke="#fffdf3"/>
      <path d="M106 94V65Q106 44 126 44H287Q308 44 308 65V94Z" fill="url(#cover-gold)" stroke="#ffdc8e" stroke-width="1.8"/>
      <path d="M107 94H308V106H107Z" fill="url(#cover-seam)"/>
      <path d="M111 55Q116 45 130 45H263" stroke="#fff1ac" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <use href="#cover-binding" x="139"/><use href="#cover-binding" x="274"/>
      <g fill="#20191b" text-anchor="middle">
        <text x="206" y="80" font-family="Tomorrow,sans-serif" font-size="23" font-weight="900" font-style="italic" letter-spacing="-1">TNX6</text>
        <text x="205" y="188" font-family="Rubik,sans-serif" font-size="108" font-weight="800" letter-spacing="-4">${number}</text>
        <text x="207" y="222" direction="rtl" font-family="Rubik,sans-serif" font-size="${year?21:26}" font-weight="600" fill="#60472a">${month}</text>
      </g>
    </g>
    <use href="#cover-spark" transform="translate(61,108) scale(1.04)"/>
    <use href="#cover-spark" transform="translate(340,198) scale(.95)"/>
    <use href="#cover-spark" transform="translate(351,183) scale(.39)"/>
    <use href="#cover-spark" transform="translate(99,239) scale(.48)"/>
    <g fill="url(#cover-gold)">
      <path d="M52 195l11-6 4 12-11 3Z" transform="rotate(-18 52 195)"/>
      <path d="M345 82l11-10 5 7-13 10Z"/>
      <path d="M85 42l8 5-5 5-6-6Z" opacity=".65"/>
      <circle cx="321" cy="46" r="2.6"/><circle cx="39" cy="140" r="2.3"/>
    </g>
  </svg>`;
}
