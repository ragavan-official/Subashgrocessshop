const fs = require('fs');
const path = require('path');

const uploadsDir = path.join(__dirname, '..', 'uploads');

function makeSvg({ bg1, bg2, accent, shape, label, sublabel }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}" />
      <stop offset="100%" stop-color="${bg2}" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="45%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="${accent}" flood-opacity="0.22"/>
    </filter>
  </defs>
  <rect width="400" height="400" rx="36" fill="url(#bg)"/>
  <circle cx="200" cy="175" r="145" fill="url(#glow)"/>
  <circle cx="330" cy="70" r="46" fill="#ffffff" fill-opacity="0.28"/>
  <circle cx="66" cy="316" r="62" fill="${accent}" fill-opacity="0.08"/>
  <ellipse cx="200" cy="288" rx="88" ry="16" fill="${accent}" fill-opacity="0.16"/>
  <g filter="url(#shadow)">
    ${shape}
  </g>
  ${
    label
      ? `<g transform="translate(200, 344)">
          <rect x="-126" y="-22" width="252" height="40" rx="20" fill="#ffffff" fill-opacity="0.86"/>
          <text x="0" y="3" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="#14532d">${label}</text>
        </g>`
      : ''
  }
  ${
    sublabel
      ? `<g transform="translate(322, 42)">
          <rect x="-48" y="-16" width="96" height="32" rx="16" fill="${accent}" fill-opacity="0.92"/>
          <text x="0" y="5" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#ffffff">${sublabel}</text>
        </g>`
      : ''
  }
</svg>`;
}

const assets = {
  // Categories
  'cat-vegetables.svg': {
    bg1: '#dcfce7', bg2: '#bbf7d0', accent: '#15803d', label: 'Vegetables',
    shape: `
      <ellipse cx="165" cy="195" rx="44" ry="52" fill="#ef4444" transform="rotate(-12 165 195)"/>
      <path d="M160 144 C150 128 175 124 170 144" fill="#16a34a"/>
      <path d="M210 232 L255 135 C262 122 280 130 272 146 L232 242 C226 254 205 246 210 232 Z" fill="#f97316"/>
      <path d="M262 132 C272 110 294 114 282 136 C296 124 306 140 282 144" fill="#15803d"/>
      <circle cx="148" cy="176" r="9" fill="#fca5a5" fill-opacity="0.65"/>
      <ellipse cx="195" cy="215" rx="42" ry="30" fill="#22c55e" transform="rotate(14 195 215)"/>
      <path d="M170 212 Q195 195 220 216" stroke="#86efac" stroke-width="5" fill="none" stroke-linecap="round"/>
    `,
  },
  'cat-fruits.svg': {
    bg1: '#ffedd5', bg2: '#fed7aa', accent: '#ea580c', label: 'Fruits',
    shape: `
      <circle cx="165" cy="196" r="54" fill="#f97316"/>
      <circle cx="148" cy="176" r="12" fill="#fdba74" fill-opacity="0.7"/>
      <ellipse cx="165" cy="144" rx="8" ry="5" fill="#15803d"/>
      <circle cx="238" cy="204" r="46" fill="#dc2626"/>
      <path d="M238 158 C238 142 248 134 256 132" stroke="#713f12" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="256" cy="142" rx="18" ry="9" fill="#16a34a" transform="rotate(-24 256 142)"/>
      <circle cx="224" cy="186" r="9" fill="#fca5a5" fill-opacity="0.6"/>
      <path d="M132 230 C166 270 232 272 262 240 C222 252 174 248 132 230 Z" fill="#facc15"/>
    `,
  },
  'cat-dairy.svg': {
    bg1: '#e0f2fe', bg2: '#bae6fd', accent: '#0284c7', label: 'Dairy',
    shape: `
      <rect x="148" y="132" width="76" height="128" rx="14" fill="#ffffff" stroke="#bae6fd" stroke-width="4"/>
      <path d="M148 136 L170 108 L202 108 L224 136 Z" fill="#38bdf8"/>
      <rect x="158" y="172" width="56" height="44" rx="8" fill="#0ea5e9" fill-opacity="0.16"/>
      <circle cx="186" cy="194" r="14" fill="#0284c7"/>
      <circle cx="182" cy="189" r="4" fill="#ffffff" fill-opacity="0.7"/>
      <path d="M230 248 L294 248 L286 196 L236 196 Z" fill="#fde047"/>
      <rect x="234" y="186" width="54" height="14" rx="7" fill="#facc15"/>
      <circle cx="252" cy="224" r="7" fill="#eab308" fill-opacity="0.45"/>
      <circle cx="272" cy="212" r="5" fill="#eab308" fill-opacity="0.45"/>
    `,
  },
  'cat-bakery.svg': {
    bg1: '#fef3c7', bg2: '#fde68a', accent: '#b45309', label: 'Bakery',
    shape: `
      <path d="M112 222 C112 162 288 162 288 222 L280 250 C280 260 272 264 260 264 L140 264 C128 264 120 260 120 250 Z" fill="#d97706"/>
      <path d="M126 218 C134 176 266 176 274 218 Z" fill="#f59e0b"/>
      <path d="M162 192 L176 214 M200 184 L212 212 M236 192 L248 214" stroke="#92400e" stroke-width="6" stroke-linecap="round"/>
      <rect x="140" y="236" width="120" height="14" rx="7" fill="#fde68a" fill-opacity="0.55"/>
    `,
  },
  'cat-snacks.svg': {
    bg1: '#ffe4e6', bg2: '#fecdd3', accent: '#e11d48', label: 'Snacks',
    shape: `
      <path d="M142 116 L258 116 L246 258 L154 258 Z" fill="#f97316"/>
      <path d="M140 112 L260 112 L256 130 L144 130 Z" fill="#ea580c"/>
      <path d="M150 252 L250 252 L254 266 L146 266 Z" fill="#ea580c"/>
      <circle cx="200" cy="186" r="40" fill="#fef08a"/>
      <ellipse cx="200" cy="186" rx="28" ry="18" fill="#f59e0b" transform="rotate(-14 200 186)"/>
      <circle cx="192" cy="182" r="3" fill="#b45309"/>
      <circle cx="208" cy="192" r="3" fill="#b45309"/>
    `,
  },
  'cat-beverages.svg': {
    bg1: '#ecfccb', bg2: '#d9f99d', accent: '#4d7c0f', label: 'Beverages',
    shape: `
      <rect x="160" y="136" width="80" height="126" rx="18" fill="#fb923c"/>
      <rect x="172" y="106" width="56" height="32" rx="8" fill="#fb923c"/>
      <rect x="168" y="96" width="64" height="16" rx="6" fill="#16a34a"/>
      <rect x="168" y="172" width="64" height="52" rx="10" fill="#ffffff" fill-opacity="0.9"/>
      <circle cx="200" cy="198" r="14" fill="#f97316"/>
      <path d="M142 184 L126 118 L108 118" stroke="#16a34a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="248" cy="158" r="12" fill="#fde047"/>
    `,
  },
  'cat-household.svg': {
    bg1: '#f3e8ff', bg2: '#e9d5ff', accent: '#7e22ce', label: 'Household',
    shape: `
      <rect x="150" y="148" width="100" height="116" rx="22" fill="#16a34a"/>
      <rect x="172" y="114" width="56" height="36" rx="8" fill="#22c55e"/>
      <rect x="166" y="100" width="68" height="20" rx="8" fill="#f97316"/>
      <rect x="166" y="182" width="68" height="54" rx="12" fill="#ffffff" fill-opacity="0.9"/>
      <path d="M200 192 L212 214 C212 222 188 222 188 214 Z" fill="#16a34a"/>
      <circle cx="258" cy="134" r="14" fill="#ffffff" fill-opacity="0.8"/>
      <circle cx="276" cy="162" r="9" fill="#ffffff" fill-opacity="0.7"/>
      <circle cx="132" cy="168" r="11" fill="#ffffff" fill-opacity="0.75"/>
    `,
  },

  // Products (20 items + default)
  'prod-default.svg': {
    bg1: '#dcfce7', bg2: '#fef9c3', accent: '#16a34a', label: 'Fresh Grocery',
    shape: `
      <rect x="136" y="138" width="128" height="126" rx="22" fill="#16a34a"/>
      <path d="M168 138 C168 98 232 98 232 138" stroke="#15803d" stroke-width="12" fill="none" stroke-linecap="round"/>
      <circle cx="200" cy="200" r="30" fill="#ffffff" fill-opacity="0.92"/>
      <path d="M188 202 L198 212 L216 190" stroke="#16a34a" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  },
  'prod-tomatoes.svg': {
    bg1: '#fee2e2', bg2: '#dcfce7', accent: '#dc2626', sublabel: '1 kg',
    shape: `
      <circle cx="164" cy="208" r="52" fill="#ef4444"/>
      <circle cx="236" cy="192" r="50" fill="#dc2626"/>
      <circle cx="198" cy="232" r="42" fill="#f87171"/>
      <path d="M164 156 L154 142 M164 156 L176 142 M164 156 L164 136" stroke="#16a34a" stroke-width="7" stroke-linecap="round"/>
      <path d="M236 142 L226 128 M236 142 L248 128 M236 142 L236 122" stroke="#16a34a" stroke-width="7" stroke-linecap="round"/>
      <circle cx="144" cy="188" r="10" fill="#fecaca" fill-opacity="0.7"/>
      <circle cx="218" cy="172" r="9" fill="#fecaca" fill-opacity="0.65"/>
    `,
  },
  'prod-potatoes.svg': {
    bg1: '#fef3c7', bg2: '#fde68a', accent: '#92400e', sublabel: '1 kg',
    shape: `
      <ellipse cx="166" cy="212" rx="56" ry="42" fill="#d97706" transform="rotate(-14 166 212)"/>
      <ellipse cx="234" cy="218" rx="50" ry="38" fill="#b45309" transform="rotate(18 234 218)"/>
      <ellipse cx="198" cy="174" rx="46" ry="34" fill="#f59e0b" transform="rotate(-6 198 174)"/>
      <circle cx="152" cy="202" r="4" fill="#78350f"/>
      <circle cx="182" cy="224" r="3" fill="#78350f"/>
      <circle cx="212" cy="168" r="4" fill="#92400e"/>
      <circle cx="244" cy="214" r="4" fill="#78350f"/>
    `,
  },
  'prod-onions.svg': {
    bg1: '#fce7f3', bg2: '#f3e8ff', accent: '#9d174d', sublabel: '1 kg',
    shape: `
      <path d="M168 122 C168 152 120 176 122 222 C124 260 212 260 214 222 C216 176 168 152 168 122 Z" fill="#be185d"/>
      <path d="M236 138 C236 166 194 186 196 226 C198 258 274 258 276 226 C278 186 236 166 236 138 Z" fill="#db2777"/>
      <path d="M168 154 C148 186 146 222 168 250 M168 154 C188 186 190 222 168 250" stroke="#fbcfe8" stroke-width="3" fill="none" opacity="0.65"/>
      <ellipse cx="150" cy="202" rx="8" ry="18" fill="#f9a8d4" opacity="0.5"/>
    `,
  },
  'prod-spinach.svg': {
    bg1: '#dcfce7', bg2: '#86efac', accent: '#15803d', sublabel: '250g',
    shape: `
      <path d="M200 264 C132 232 126 144 200 112 C274 144 268 232 200 264 Z" fill="#16a34a"/>
      <path d="M166 254 C112 230 100 176 142 146 C182 152 184 218 166 254 Z" fill="#22c55e"/>
      <path d="M234 254 C288 230 300 176 258 146 C218 152 216 218 234 254 Z" fill="#15803d"/>
      <path d="M200 128 L200 262 M200 166 L168 146 M200 198 L232 178" stroke="#bbf7d0" stroke-width="5" stroke-linecap="round"/>
    `,
  },
  'prod-bananas.svg': {
    bg1: '#fef9c3', bg2: '#fef08a', accent: '#ca8a04', sublabel: '6 pcs',
    shape: `
      <path d="M132 132 C118 214 196 266 278 238 C232 238 168 202 154 130 Z" fill="#eab308"/>
      <path d="M150 126 C138 200 208 248 286 218 C240 220 182 188 170 124 Z" fill="#facc15"/>
      <path d="M168 122 C164 188 220 228 288 196 C248 198 200 172 188 120 Z" fill="#fde047"/>
      <rect x="132" y="114" width="46" height="16" rx="8" fill="#854d0e" transform="rotate(-12 155 122)"/>
    `,
  },
  'prod-apples.svg': {
    bg1: '#fee2e2', bg2: '#ffedd5', accent: '#dc2626', sublabel: '1 kg',
    shape: `
      <path d="M168 152 C122 142 104 202 132 246 C148 268 172 256 184 252 C196 256 220 268 236 246 C264 202 246 142 200 152 C190 154 178 154 168 152 Z" fill="#ef4444"/>
      <path d="M184 152 C184 128 196 116 208 112" stroke="#713f12" stroke-width="7" fill="none" stroke-linecap="round"/>
      <ellipse cx="218" cy="128" rx="22" ry="11" fill="#16a34a" transform="rotate(-22 218 128)"/>
      <ellipse cx="144" cy="192" rx="11" ry="20" fill="#fca5a5" opacity="0.65" transform="rotate(-14 144 192)"/>
    `,
  },
  'prod-mangoes.svg': {
    bg1: '#ffedd5', bg2: '#fef08a', accent: '#ea580c', sublabel: '1 kg',
    shape: `
      <path d="M214 124 C156 124 124 182 142 232 C158 272 222 268 252 226 C276 192 262 124 214 124 Z" fill="#f59e0b"/>
      <path d="M214 124 C180 128 156 164 156 204 C178 214 232 210 256 176 C262 146 242 124 214 124 Z" fill="#f97316" fill-opacity="0.72"/>
      <path d="M212 126 L218 106" stroke="#713f12" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="242" cy="116" rx="22" ry="10" fill="#16a34a" transform="rotate(-16 242 116)"/>
      <ellipse cx="174" cy="196" rx="10" ry="20" fill="#fef08a" opacity="0.65" transform="rotate(14 174 196)"/>
    `,
  },
  'prod-milk.svg': {
    bg1: '#e0f2fe', bg2: '#f0f9ff', accent: '#0284c7', sublabel: '1 L',
    shape: `
      <rect x="148" y="138" width="104" height="130" rx="16" fill="#ffffff" stroke="#7dd3fc" stroke-width="5"/>
      <path d="M148 142 L176 106 L224 106 L252 142 Z" fill="#0ea5e9"/>
      <rect x="158" y="176" width="84" height="58" rx="10" fill="#e0f2fe"/>
      <circle cx="200" cy="205" r="18" fill="#0284c7"/>
      <path d="M200 192 C200 192 212 206 212 212 C212 220 188 220 188 212 C188 206 200 192 200 192 Z" fill="#ffffff"/>
    `,
  },
  'prod-curd.svg': {
    bg1: '#f0f9ff', bg2: '#e0f2fe', accent: '#0369a1', sublabel: '500g',
    shape: `
      <path d="M132 162 L268 162 L250 256 C248 264 240 268 230 268 L170 268 C160 268 152 264 150 256 Z" fill="#ffffff" stroke="#38bdf8" stroke-width="5"/>
      <ellipse cx="200" cy="162" rx="68" ry="18" fill="#e0f2fe" stroke="#38bdf8" stroke-width="4"/>
      <path d="M144 202 L256 202 L252 226 L148 226 Z" fill="#0284c7"/>
      <circle cx="200" cy="158" r="22" fill="#ffffff"/>
      <path d="M196 146 C202 128 218 118 226 112" stroke="#94a3b8" stroke-width="7" fill="none" stroke-linecap="round"/>
    `,
  },
  'prod-paneer.svg': {
    bg1: '#fefce8', bg2: '#e0f2fe', accent: '#16a34a', sublabel: '200g',
    shape: `
      <polygon points="140,174 206,142 266,174 200,206" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/>
      <polygon points="140,174 200,206 200,256 140,224" fill="#f1f5f9" stroke="#e2e8f0" stroke-width="3"/>
      <polygon points="200,206 266,174 266,224 200,256" fill="#e2e8f0"/>
      <rect x="150" y="132" width="44" height="34" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" transform="rotate(-12 172 149)"/>
      <circle cx="234" cy="136" r="14" fill="#16a34a" opacity="0.9"/>
      <path d="M228 136 L233 141 L241 131" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    `,
  },
  'prod-bread.svg': {
    bg1: '#fef3c7', bg2: '#fed7aa', accent: '#b45309', sublabel: '400g',
    shape: `
      <rect x="128" y="156" width="144" height="106" rx="22" fill="#d97706"/>
      <ellipse cx="164" cy="158" rx="38" ry="30" fill="#f59e0b"/>
      <ellipse cx="236" cy="158" rx="38" ry="30" fill="#f59e0b"/>
      <ellipse cx="200" cy="150" rx="44" ry="34" fill="#fbbf24"/>
      <rect x="148" y="182" width="104" height="66" rx="14" fill="#fde68a"/>
      <circle cx="176" cy="206" r="4" fill="#d97706" opacity="0.4"/>
      <circle cx="222" cy="224" r="5" fill="#d97706" opacity="0.4"/>
      <circle cx="202" cy="198" r="3" fill="#d97706" opacity="0.35"/>
    `,
  },
  'prod-croissant.svg': {
    bg1: '#ffedd5', bg2: '#fef3c7', accent: '#c2410c', sublabel: '4 pcs',
    shape: `
      <path d="M108 228 C126 146 274 146 292 228 C258 242 232 222 200 222 C168 222 142 242 108 228 Z" fill="#d97706"/>
      <path d="M148 164 C162 184 162 208 152 228 M200 156 L200 222 M252 164 C238 184 238 208 248 228" stroke="#92400e" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="200" cy="176" rx="22" ry="10" fill="#fcd34d" opacity="0.6"/>
    `,
  },
  'prod-buns.svg': {
    bg1: '#fef3c7', bg2: '#fde68a', accent: '#92400e', sublabel: '6 pcs',
    shape: `
      <ellipse cx="164" cy="206" rx="54" ry="42" fill="#d97706"/>
      <ellipse cx="236" cy="206" rx="54" ry="42" fill="#f59e0b"/>
      <ellipse cx="200" cy="182" rx="56" ry="44" fill="#fbbf24"/>
      <circle cx="182" cy="166" r="4" fill="#fef9c3"/>
      <circle cx="204" cy="158" r="4" fill="#fef9c3"/>
      <circle cx="222" cy="168" r="4" fill="#fef9c3"/>
      <circle cx="196" cy="178" r="3" fill="#fef9c3"/>
    `,
  },
  'prod-chips.svg': {
    bg1: '#ffedd5', bg2: '#fee2e2', accent: '#ea580c', sublabel: '150g',
    shape: `
      <path d="M140 112 L260 112 L248 264 L152 264 Z" fill="#f97316"/>
      <rect x="138" y="104" width="124" height="20" rx="6" fill="#dc2626"/>
      <rect x="148" y="254" width="104" height="18" rx="6" fill="#dc2626"/>
      <circle cx="200" cy="188" r="42" fill="#fef08a"/>
      <path d="M172 192 C184 166 216 164 228 190 C214 210 186 212 172 192 Z" fill="#f59e0b"/>
    `,
  },
  'prod-almonds.svg': {
    bg1: '#fef3c7', bg2: '#fed7aa', accent: '#9a3412', sublabel: '250g',
    shape: `
      <path d="M168 134 C126 168 130 242 172 252 C202 222 196 166 168 134 Z" fill="#92400e"/>
      <path d="M236 146 C198 176 202 246 240 256 C268 228 262 174 236 146 Z" fill="#b45309"/>
      <path d="M200 118 C164 152 168 216 204 226 C230 198 226 148 200 118 Z" fill="#d97706"/>
      <path d="M198 140 L198 204" stroke="#78350f" stroke-width="3" opacity="0.5"/>
    `,
  },
  'prod-cookies.svg': {
    bg1: '#fef3c7', bg2: '#fde68a', accent: '#92400e', sublabel: '200g',
    shape: `
      <circle cx="176" cy="204" r="56" fill="#d97706"/>
      <circle cx="238" cy="176" r="46" fill="#f59e0b"/>
      <circle cx="158" cy="186" r="7" fill="#451a03"/>
      <circle cx="192" cy="182" r="6" fill="#451a03"/>
      <circle cx="166" cy="224" r="7" fill="#451a03"/>
      <circle cx="198" cy="220" r="6" fill="#451a03"/>
      <circle cx="232" cy="162" r="6" fill="#451a03"/>
      <circle cx="256" cy="184" r="6" fill="#451a03"/>
      <circle cx="232" cy="194" r="5" fill="#451a03"/>
    `,
  },
  'prod-juice.svg': {
    bg1: '#ffedd5', bg2: '#fef08a', accent: '#ea580c', sublabel: '1 L',
    shape: `
      <rect x="148" y="132" width="104" height="136" rx="18" fill="#fb923c"/>
      <rect x="170" y="102" width="60" height="32" rx="8" fill="#f97316"/>
      <rect x="164" y="92" width="72" height="18" rx="6" fill="#16a34a"/>
      <rect x="158" y="168" width="84" height="66" rx="12" fill="#ffffff" fill-opacity="0.92"/>
      <circle cx="200" cy="201" r="22" fill="#f97316"/>
      <circle cx="200" cy="201" r="14" fill="#fde047"/>
      <ellipse cx="206" cy="178" rx="9" ry="4" fill="#16a34a"/>
    `,
  },
  'prod-tea.svg': {
    bg1: '#dcfce7', bg2: '#fef3c7', accent: '#15803d', sublabel: '250g',
    shape: `
      <rect x="142" y="128" width="116" height="138" rx="18" fill="#15803d"/>
      <rect x="156" y="160" width="88" height="72" rx="12" fill="#fef3c7"/>
      <path d="M200 174 C178 184 176 212 200 220 C224 212 222 184 200 174 Z" fill="#16a34a"/>
      <path d="M200 178 L200 218" stroke="#bbf7d0" stroke-width="3"/>
      <rect x="154" y="116" width="92" height="18" rx="7" fill="#f97316"/>
    `,
  },
  'prod-coconut.svg': {
    bg1: '#dcfce7', bg2: '#e0f2fe', accent: '#16a34a', sublabel: '350ml',
    shape: `
      <ellipse cx="200" cy="208" rx="62" ry="56" fill="#22c55e"/>
      <path d="M150 184 L200 144 L250 184 Z" fill="#16a34a"/>
      <ellipse cx="200" cy="176" rx="34" ry="12" fill="#ecfccb"/>
      <path d="M200 174 L228 104 L250 100" stroke="#f97316" stroke-width="8" fill="none" stroke-linecap="round"/>
      <ellipse cx="170" cy="212" rx="10" ry="22" fill="#bbf7d0" opacity="0.5"/>
    `,
  },
  'prod-dishwash.svg': {
    bg1: '#ecfccb', bg2: '#dcfce7', accent: '#16a34a', sublabel: '500ml',
    shape: `
      <rect x="152" y="142" width="96" height="126" rx="26" fill="#84cc16"/>
      <rect x="180" y="106" width="40" height="38" rx="8" fill="#65a30d"/>
      <rect x="174" y="96" width="52" height="16" rx="6" fill="#f97316"/>
      <rect x="164" y="176" width="72" height="58" rx="12" fill="#ffffff" fill-opacity="0.92"/>
      <circle cx="200" cy="205" r="18" fill="#facc15"/>
      <circle cx="256" cy="136" r="12" fill="#ffffff" opacity="0.8"/>
      <circle cx="136" cy="158" r="10" fill="#ffffff" opacity="0.8"/>
    `,
  },
  'prod-detergent.svg': {
    bg1: '#e0e7ff', bg2: '#f3e8ff', accent: '#4f46e5', sublabel: '1 L',
    shape: `
      <rect x="138" y="138" width="124" height="130" rx="24" fill="#16a34a"/>
      <rect x="218" y="160" width="32" height="62" rx="14" fill="#dcfce7"/>
      <rect x="168" y="102" width="48" height="38" rx="10" fill="#f97316"/>
      <rect x="150" y="176" width="66" height="58" rx="12" fill="#ffffff" fill-opacity="0.92"/>
      <path d="M183 188 L195 212 C195 220 171 220 171 212 Z" fill="#16a34a"/>
      <circle cx="258" cy="126" r="11" fill="#ffffff" opacity="0.85"/>
    `,
  },
};

function generateImages() {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  let count = 0;
  for (const [filename, config] of Object.entries(assets)) {
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, makeSvg(config), 'utf8');
    count++;
  }
  console.log(`Generated ${count} crisp SVG assets in /server/uploads`);
}

if (require.main === module) {
  generateImages();
}

module.exports = generateImages;
