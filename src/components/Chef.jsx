// The little chef on the "writing your recipe" screen: he stirs, seasons and smiles.
// Drawn from the supplied loader, in SpiceSight's colours. Motion lives in index.css.
export default function Chef() {
  return (
    <svg className="chef" viewBox="0 0 460 346" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <g transform="translate(30 0)">
        <circle className="chef-disc" cx="200" cy="190" r="200" />
        <g className="c-body">
        {/* jacket */}
        <path d="M140 352Q134 214 200 212Q266 214 260 352Z" fill="#fff" />
        <path d="M140 352Q135 250 158 226Q150 290 172 352Z" fill="#d3dfd9" />
        <path d="M203 236V350" stroke="#d3dfd9" strokeWidth="4" />
        <g fill="#0e2a22"><circle cx="180" cy="252" r="5" /><circle cx="224" cy="252" r="5" /></g>
        {/* head */}
        <g className="c-head">
        <circle cx="153" cy="172" r="11" fill="#e9a77c" /><circle cx="247" cy="172" r="11" fill="#f6bd94" />
        <rect x="154" y="112" width="92" height="104" rx="45" fill="#f6bd94" />
        <path d="M154 150v21a45 45 0 0 0 45 45h6Q166 202 168 140Z" fill="#e9a77c" />
        <path d="M153 130h13v26q-13 0-13-12ZM247 130h-13v26q13 0 13-12Z" fill="#5b2a1a" />
        <circle cx="173" cy="183" r="9" fill="#ef7f62" opacity=".7" /><circle cx="234" cy="183" r="9" fill="#ef7f62" opacity=".7" />
        <g className="c-eyes">
        <g className="c-open"><ellipse cx="184" cy="160" rx="5.5" ry="7.5" fill="#0e2a22" /><ellipse cx="217" cy="160" rx="5.5" ry="7.5" fill="#0e2a22" /><circle cx="186" cy="157" r="2" fill="#fff" /><circle cx="219" cy="157" r="2" fill="#fff" /></g>
        <path className="c-happy" opacity="0" d="M176 163q8-10 16 0M209 163q8-10 16 0" fill="none" stroke="#0e2a22" strokeWidth="5" strokeLinecap="round" />
        <path d="M176 146q8-6 15-1M210 145q8-5 15 1" fill="none" stroke="#5b2a1a" strokeWidth="4.5" strokeLinecap="round" />
        </g>
        <path d="M193 194q10 11 20 0Z" fill="#8d1f1c" />
        <path d="M203 182Q190 176 180 186Q174 192 167 187Q172 202 188 199Q199 197 203 190Q207 197 218 199Q234 202 239 187Q232 192 226 186Q216 176 203 182Z" fill="#5b2a1a" />
        <ellipse cx="204" cy="177" rx="10" ry="8" fill="#e98f68" />
        <g className="c-puff">
        <path d="M160 114Q152 104 146 100A30 30 0 0 1 158 46A44 44 0 0 1 242 46A30 30 0 0 1 254 100Q248 104 240 114Z" fill="#fff" />
        <path d="M160 114Q152 104 146 100A30 30 0 0 1 158 46Q150 84 178 114Z" fill="#d3dfd9" />
        <path d="M191 108Q193 92 188 78M216 108Q215 92 221 80" fill="none" stroke="#d3dfd9" strokeWidth="5" strokeLinecap="round" />
        </g>
        <rect x="150" y="106" width="100" height="30" rx="8" fill="#fff" />
        <path d="M158 106h16v30h-16a8 8 0 0 1-8-8v-14a8 8 0 0 1 8-8Z" fill="#d3dfd9" />
        </g>
        {/* neckerchief */}
        <path d="M160 214Q200 236 242 214L238 230Q202 246 164 230Z" fill="#ffc02e" />
        <path d="M202 234L184 256L202 251L219 257Z" fill="#e09e12" /><circle cx="202" cy="236" r="8" fill="#ffc02e" />
        </g>
        {/* stove */}
        <g className="c-flame"><path d="M130 328Q126 312 136 302Q143 312 150 303Q158 296 164 306Q173 294 182 303Q191 294 200 303Q209 294 218 303Q227 294 236 306Q242 296 250 303Q257 312 264 302Q274 312 270 328Z" fill="#ffc02e" /><path d="M146 328Q144 317 155 313Q164 320 174 311Q187 319 200 311Q213 319 226 311Q236 320 245 313Q256 317 254 328Z" fill="#fff3c4" /></g>
        <rect x="112" y="325" width="176" height="22" rx="7" fill="#07251c" /><rect x="112" y="325" width="176" height="6" rx="3" fill="#3f7564" />
        <circle cx="180" cy="339" r="4" fill="#ffc02e" /><circle cx="200" cy="339" r="4" fill="#ffc02e" /><circle cx="220" cy="339" r="4" fill="#ffc02e" />
        {/* pot, back half and soup */}
        <ellipse cx="200" cy="268" rx="88" ry="15" fill="#66726e" />
        <ellipse cx="200" cy="272" rx="80" ry="11" fill="#ff9f1c" /><ellipse cx="192" cy="270" rx="58" ry="6" fill="#ffb84d" />
        <g className="c-bit"><rect x="160" y="265" width="14" height="8" rx="3" fill="#e5432d" /><ellipse cx="190" cy="273" rx="8" ry="4" fill="#5c9b3a" /></g>
        <g className="c-bit" style={{ animationDelay: "-.7s" }}><rect x="246" y="266" width="13" height="8" rx="3" fill="#e5432d" /><ellipse cx="142" cy="270" rx="7" ry="4" fill="#5c9b3a" /></g>
        <circle className="c-bubble" cx="176" cy="263" r="6" fill="#ffd08a" /><circle className="c-bubble" style={{ animationDelay: "-.4s" }} cx="250" cy="263" r="5" fill="#ffd08a" /><circle className="c-bubble" style={{ animationDelay: "-.75s" }} cx="204" cy="265" r="5" fill="#ffd08a" />
        {/* seasoning arm */}
        <g className="c-season">
        <g transform="rotate(128 110 204)"><rect x="97" y="168" width="26" height="42" rx="6" fill="#ffc02e" /><rect x="97" y="182" width="26" height="12" fill="#fff3c4" /><path d="M97 170v-4a13 11 0 0 1 26 0v4Z" fill="#0e2a22" /></g>
        <path d="M162 248Q92 290 104 224" fill="none" stroke="#d3dfd9" strokeWidth="31" strokeLinecap="round" />
        <path d="M162 245Q95 283 104 221" fill="none" stroke="#fff" strokeWidth="25" strokeLinecap="round" />
        <circle cx="107" cy="205" r="14" fill="#f6bd94" />
        </g>
        <g fill="#0e2a22"><circle className="c-grain" cx="151" cy="238" r="3" /><circle className="c-grain" style={{ animationDelay: "-5.88s" }} cx="143" cy="236" r="2.5" /><circle className="c-grain" style={{ animationDelay: "-5.8s" }} cx="159" cy="237" r="2.7" /></g>
        {/* stirring arm */}
        <g className="c-stir">
        <g className="c-spoon"><path d="M288 188L238 278" stroke="#7a4a2b" strokeWidth="9" strokeLinecap="round" /><ellipse cx="235" cy="284" rx="11" ry="15" transform="rotate(29 235 284)" fill="#7a4a2b" /></g>
        <path d="M240 248Q312 288 284 234" fill="none" stroke="#d3dfd9" strokeWidth="31" strokeLinecap="round" />
        <path d="M240 245Q309 282 284 231" fill="none" stroke="#fff" strokeWidth="25" strokeLinecap="round" />
        <circle cx="277" cy="214" r="14" fill="#f6bd94" />
        </g>
        {/* pot, front */}
        <path d="M114 282H98a8 8 0 0 0 0 16h18M286 282h16a8 8 0 0 1 0 16h-18" fill="none" stroke="#99a4a0" strokeWidth="8" />
        <path d="M112 268Q200 298 288 268L281 300Q279 312 266 312H134Q121 312 119 300Z" fill="#c3cbc8" />
        <path d="M112 268Q130 275 150 279L156 312H134Q121 312 119 300Z" fill="#99a4a0" />
        <path d="M112 268Q200 298 288 268" fill="none" stroke="#f4f7f6" strokeWidth="4" strokeLinecap="round" />
        <path className="c-steam" d="M318 226q-11-15 0-30t0-30" /><path className="c-steam" style={{ animationDelay: "-1.3s" }} d="M340 214q-10-13 0-26t0-26" /><path className="c-steam" style={{ animationDelay: "-.6s" }} d="M68 222q-11-15 0-30t0-30" />
      </g>
    </svg>
  );
}
