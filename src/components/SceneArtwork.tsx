import React from 'react';
import {interpolate} from 'remotion';
import type {ArtId, SceneDefinition} from '../data/episode';

interface ArtProps {
  scene: SceneDefinition;
  frame: number;
}

type Mood = 'river' | 'violet' | 'moss' | 'forge' | 'ocean' | 'harbor' | 'midnight';

const PALETTES: Record<Mood, {top: string; middle: string; low: string; glow: string}> = {
  river: {top: '#07121B', middle: '#102B35', low: '#16434A', glow: '#4AC8C0'},
  violet: {top: '#0A101D', middle: '#211B36', low: '#173D49', glow: '#A879E6'},
  moss: {top: '#0A1717', middle: '#17312D', low: '#345348', glow: '#A9C97C'},
  forge: {top: '#100D13', middle: '#321A1A', low: '#693A2A', glow: '#FF8D4E'},
  ocean: {top: '#07131E', middle: '#0B2B3A', low: '#145161', glow: '#66D7D0'},
  harbor: {top: '#18171F', middle: '#45323A', low: '#805439', glow: '#F0B966'},
  midnight: {top: '#050A13', middle: '#101F2D', low: '#123541', glow: '#70D8CC'},
};

const clampProgress = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

const Backdrop: React.FC<{id: string; mood: Mood}> = ({id, mood}) => {
  const palette = PALETTES[mood];
  return (
    <g data-layer="background" data-backdrop={mood}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0.08" y2="1">
          <stop offset="0" stopColor={palette.top} />
          <stop offset="0.56" stopColor={palette.middle} />
          <stop offset="1" stopColor={palette.low} />
        </linearGradient>
        <radialGradient id={`${id}-spot`} cx="51%" cy="49%" r="68%">
          <stop offset="0" stopColor={palette.glow} stopOpacity="0.19" />
          <stop offset="0.52" stopColor={palette.glow} stopOpacity="0.055" />
          <stop offset="1" stopColor="#02060B" stopOpacity="0.58" />
        </radialGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0A3441" />
          <stop offset="0.48" stopColor="#1A6970" />
          <stop offset="1" stopColor="#092B38" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="14" result="soft" />
          <feMerge><feMergeNode in="soft" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="1080" height="1920" fill={`url(#${id}-sky)`} />
      <rect width="1080" height="1920" fill={`url(#${id}-spot)`} />
      <path d="M0 1810C205 1756 340 1851 534 1798S884 1768 1080 1812V1920H0Z" fill="#02070C" fillOpacity="0.34" />
      <g fill="#F7EAD0" opacity="0.14">
        <circle cx="125" cy="564" r="2" />
        <circle cx="946" cy="504" r="2.5" />
        <circle cx="858" cy="706" r="1.6" />
        <circle cx="205" cy="901" r="1.5" />
        <circle cx="967" cy="1025" r="2" />
        <circle cx="124" cy="1197" r="1.6" />
      </g>
    </g>
  );
};

const WaterSurface: React.FC<{id: string; frame: number; top: number; color?: string}> = ({id, frame, top, color = '#71D5CA'}) => {
  const drift = -((frame * 0.72) % 210);
  return (
    <g data-layer="water" data-water-id={id}>
      <path
        d={`M0 ${top}Q154 ${top - 31} 328 ${top + 8}T674 ${top + 1}T1080 ${top - 6}V1530H0Z`}
        fill={`url(#${id}-water)`}
      />
      <path
        d={`M0 ${top + 24}Q178 ${top - 2} 352 ${top + 32}T700 ${top + 21}T1080 ${top + 37}`}
        fill="none"
        stroke={color}
        strokeOpacity="0.36"
        strokeWidth="4"
      />
      <g transform={`translate(${drift} 0)`} opacity="0.65">
        <path d={`M-210 ${top + 116}q48 -15 96 0t96 0t96 0t96 0t96 0t96 0t96 0t96 0t96 0`} fill="none" stroke="#B5E9D9" strokeOpacity="0.34" strokeWidth="3" strokeLinecap="round" />
        <path d={`M-115 ${top + 198}q42 -11 84 0t84 0t84 0t84 0t84 0t84 0t84 0t84 0t84 0`} fill="none" stroke="#D9F0D7" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
};

const Portal: React.FC<{id: string; x: number; y: number; frame: number; size?: number; openFrom?: number; opacity?: number; rotationOffset?: number}> = ({
  id, x, y, frame, size = 1, openFrom = 0.52, opacity = 1, rotationOffset = 0,
}) => {
  const opening = openFrom + (1 - openFrom) * clampProgress(frame, 0, 92);
  const rotation = frame * 0.42 + rotationOffset;
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} opacity={opacity} data-layer="portal" data-open={opening.toFixed(2)}>
      <ellipse rx="288" ry="194" fill="#7654D7" fillOpacity="0.16" filter={`url(#${id}-glow)`} />
      <g transform={`scale(${opening} ${opening})`}>
        <g transform={`rotate(${rotation}) scale(1 0.62)`}>
          <ellipse rx="244" ry="157" fill="#251641" fillOpacity="0.9" stroke="#A982E8" strokeOpacity="0.92" strokeWidth="13" />
          <ellipse rx="205" ry="129" fill="none" stroke="#70DED2" strokeWidth="7" strokeDasharray="88 20 36 20" />
          <ellipse rx="166" ry="103" fill="none" stroke="#E496DB" strokeOpacity="0.85" strokeWidth="5" strokeDasharray="40 28" />
          <path d="M-217 -4C-140 -95 112 -102 217 -18M-205 18C-130 98 120 99 202 14" fill="none" stroke="#D5FCED" strokeOpacity="0.7" strokeWidth="4" />
        </g>
        <ellipse rx="119" ry="79" fill="#0A1020" fillOpacity="0.92" stroke="#D7B7FF" strokeOpacity="0.5" strokeWidth="4" />
        <path d="M-82 11Q-32 -48 18 -6T83 4M-68 40Q-20 -7 28 39" fill="none" stroke="#74E7DB" strokeOpacity="0.62" strokeWidth="6" strokeLinecap="round" />
        <circle cx="-160" cy="-10" r="7" fill="#F3C879" />
        <circle cx="148" cy="41" r="6" fill="#72E5DA" />
      </g>
    </g>
  );
};

const PaddleWheel: React.FC<{cx: number; cy: number; radius: number; rotation: number}> = ({cx, cy, radius, rotation}) => (
  <g transform={`translate(${cx} ${cy}) rotate(${rotation})`}>
    <circle r={radius + 9} fill="#091722" stroke="#A9B4AA" strokeWidth="7" />
    <circle r={radius - 5} fill="#24404A" stroke="#D0B17A" strokeWidth="6" />
    {Array.from({length: 8}, (_, index) => (
      <g key={`paddle-${index}`} transform={`rotate(${index * 45})`}>
        <path d={`M-8 ${-radius - 25}H8V${-radius - 2}H-8Z`} fill="#D7BE8D" stroke="#18272D" strokeWidth="3" />
      </g>
    ))}
    <circle r="13" fill="#D6A665" stroke="#F4E3BD" strokeWidth="4" />
  </g>
);

const Steamship: React.FC<{x: number; y: number; scale?: number; frame: number; outriggers?: boolean}> = ({
  x, y, scale = 1, frame, outriggers = false,
}) => {
  const bob = Math.sin(frame * 0.055) * 4;
  const smoke = [
    {x: 95, y: -287, r: 27},
    {x: 112, y: -331, r: 33},
    {x: 145, y: -371, r: 25},
    {x: 163, y: -409, r: 18},
  ];
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${scale})`} data-ship="iron-steamer">
      <ellipse cx="5" cy="122" rx="370" ry="28" fill="#02070D" fillOpacity="0.52" />
      {outriggers ? (
        <g opacity="0.9">
          <path d="M-218 -98L-252 -330M242 -92L286 -299" stroke="#BEA26D" strokeWidth="8" />
          <path d="M-248 -308L-111 -116H-248Z" fill="#DBCCAA" fillOpacity="0.91" stroke="#172833" strokeWidth="6" />
          <path d="M285 -278L173 -114H285Z" fill="#D8C9A6" fillOpacity="0.88" stroke="#172833" strokeWidth="6" />
          <path d="M-262 -115H-314M247 -111H321" stroke="#C6AE78" strokeWidth="6" />
        </g>
      ) : null}
      <path d="M-354 -13H318L365 -5L309 76Q277 113 184 118H-245Q-302 106 -354 -13Z" fill="#10232F" stroke="#040B12" strokeWidth="15" strokeLinejoin="round" />
      <path d="M-311 10H328L292 57H-277Z" fill="#355460" stroke="#9BB5B2" strokeWidth="5" />
      <path d="M-280 57Q-164 82 -47 70T278 57" fill="none" stroke="#D4B47A" strokeWidth="7" />
      <path d="M-137 -13V-94H174V-13Z" fill="#1B3944" stroke="#06121B" strokeWidth="9" />
      <path d="M-91 -94V-151H79V-94Z" fill="#294C56" stroke="#06121B" strokeWidth="8" />
      <path d="M-82 -82H59M-80 -37H-38M-16 -37H25M47 -37H92M115 -37H150" stroke="#DDB975" strokeWidth="8" strokeLinecap="round" />
      <path d="M80 -147V-277H136V-147Z" fill="#813F35" stroke="#091620" strokeWidth="8" />
      <path d="M72 -267H143" stroke="#E2B46C" strokeWidth="10" />
      <path d="M96 -279Q80 -306 94 -330M120 -282Q109 -317 132 -345" fill="none" stroke="#E5E6D7" strokeOpacity="0.74" strokeWidth="13" strokeLinecap="round" />
      {smoke.map((puff, index) => (
        <circle
          key={`smoke-${index}`}
          cx={puff.x + Math.sin(frame * 0.035 + index) * 12}
          cy={puff.y - ((frame * 0.52 + index * 18) % 36)}
          r={puff.r}
          fill={index % 2 ? '#D8DED5' : '#BBCBC8'}
          fillOpacity={0.2 + (index % 2) * 0.06}
        />
      ))}
      <PaddleWheel cx={-101} cy={87} radius={53} rotation={frame * 4.4} />
      <PaddleWheel cx={206} cy={84} radius={53} rotation={-frame * 4.4} />
      <path d="M-354 -10L-389 -23L-378 -1Z" fill="#D69454" />
      <g fill="#F3D59C" stroke="#263D45" strokeWidth="4">
        {[-245, -186, -127, -68, -9, 50, 109, 168, 227].map((cx) => <circle key={`porthole-${cx}`} cx={cx} cy={31} r="8" />)}
      </g>
    </g>
  );
};

const WoodenShip: React.FC<{x: number; y: number; scale?: number; frame: number}> = ({x, y, scale = 1, frame}) => (
  <g transform={`translate(${x} ${y + Math.sin(frame * 0.04 + 1) * 3}) scale(${scale})`} data-ship="wooden-sailer">
    <ellipse cx="0" cy="83" rx="218" ry="20" fill="#02070B" fillOpacity="0.38" />
    <path d="M-207 -4H207L158 58Q123 79 42 83H-124Q-171 65 -207 -4Z" fill="#553726" stroke="#11171B" strokeWidth="10" strokeLinejoin="round" />
    <path d="M-174 13H171L142 46H-149Z" fill="#996442" />
    <path d="M-59 -8V-203M99 -6V-166" stroke="#C5A56E" strokeWidth="9" />
    <path d="M-55 -186L48 -20H-55Z" fill="#E4D5B7" stroke="#344149" strokeWidth="6" />
    <path d="M99 -150L174 -20H99Z" fill="#D8C7A4" stroke="#344149" strokeWidth="6" />
    <path d="M-61 -15H113V-71H-61Z" fill="#78543B" stroke="#1F2930" strokeWidth="7" />
    <path d="M-195 11Q-109 40 -20 29T175 11" fill="none" stroke="#D6B17A" strokeWidth="5" />
    <path d="M-170 51H-108M-79 62H-16M24 64H93M122 49H156" stroke="#C08A54" strokeWidth="4" />
    <circle cx="-26" cy="-39" r="6" fill="#F1D5A0" />
  </g>
);

const Mangrove: React.FC<{x: number; y: number; scale?: number; sway: number; color?: string}> = ({x, y, scale = 1, sway, color = '#214B43'}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} opacity="0.95">
    <path d={`M0 0Q${sway} -78 -8 -192`} fill="none" stroke="#594937" strokeWidth="18" strokeLinecap="round" />
    <path d="M-2 -30Q-48 -77 -70 -145M2 -34Q53 -82 72 -152M0 -45Q-8 -103 21 -178" fill="none" stroke="#735A3E" strokeWidth="9" strokeLinecap="round" />
    <path d="M-83 -145C-112 -174 -88 -211 -52 -191C-49 -230 -1 -235 11 -199C43 -228 78 -204 67 -174C105 -181 119 -146 90 -126C112 -93 79 -75 50 -90C21 -57 -17 -68 -15 -97C-49 -77 -88 -102 -71 -127Z" fill={color} stroke="#102820" strokeWidth="7" />
    <path d="M-69 -155Q-35 -185 -6 -185M17 -179Q46 -195 73 -172M-43 -112Q-8 -133 21 -108M34 -140Q56 -151 78 -135" fill="none" stroke="#A1B77B" strokeOpacity="0.62" strokeWidth="4" strokeLinecap="round" />
    <path d="M-5 -8Q-44 32 -58 106M0 -6Q23 39 30 117M5 -7Q59 27 84 100M-1 -8Q-14 40 -9 123" fill="none" stroke="#70583D" strokeWidth="8" strokeLinecap="round" />
  </g>
);

const Flare: React.FC<{x: number; y: number; frame: number; scale?: number}> = ({x, y, frame, scale = 1}) => {
  const pulse = 0.78 + Math.sin(frame * 0.22) * 0.12;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={pulse}>
      <circle r="74" fill="#FFD26D" fillOpacity="0.18" filter="url(#s07-glow)" />
      <path d="M0 -45L11 -12L43 0L11 12L0 45L-11 12L-43 0L-11 -12Z" fill="#FFE8A2" stroke="#F0A958" strokeWidth="5" />
      <circle r="10" fill="#FFFFFF" />
      <path d="M-7 28Q-37 65 -49 102" fill="none" stroke="#FFAA69" strokeWidth="8" strokeLinecap="round" />
    </g>
  );
};

const HookArt: React.FC<{frame: number}> = ({frame}) => {
  const shipX = interpolate(frame, [0, 82], [176, 515], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const shipY = interpolate(frame, [0, 82], [1168, 1122], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <>
      <Backdrop id="s01" mood="river" />
      <g data-layer="background">
        <path d="M0 1037Q131 956 254 1011T505 1000T774 1018T1080 976V1305H0Z" fill="#102E31" />
        <Mangrove x={47} y={1180} scale={0.72} sway={-8} />
        <Mangrove x={978} y={1162} scale={0.87} sway={10} color="#2B5145" />
        <path d="M0 1110Q170 1037 338 1090T677 1084T1080 1057V1404H0Z" fill="#133B3D" />
      </g>
      <g data-layer="midground">
        <Portal id="s01" x={704} y={804} frame={frame} size={0.92} openFrom={0.62} />
        <path d="M725 1005Q622 1085 476 1130" fill="none" stroke="#9DECE1" strokeOpacity="0.37" strokeWidth="5" strokeDasharray="5 18" />
        <g transform="translate(106 442)">
          <rect width="242" height="70" rx="18" fill="#0B1A22" fillOpacity="0.78" stroke="#CCAA72" strokeOpacity="0.82" strokeWidth="2" />
          <text x="22" y="31" fill="#F2D39A" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="23" fontWeight="800" letterSpacing="2">1509</text>
          <text x="22" y="54" fill="#C5D1CB" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="13" fontWeight="700" letterSpacing="1.8">SKENARIO ALTERNATIF</text>
        </g>
      </g>
      <g data-layer="foreground">
        <WaterSurface id="s01" frame={frame} top={1195} color="#8DE0D2" />
        <Steamship x={shipX} y={shipY} scale={0.82} frame={frame} />
        <path d="M90 1348Q212 1308 327 1340M708 1360Q851 1318 1002 1354" fill="none" stroke="#ACE5D2" strokeOpacity="0.27" strokeWidth="4" />
      </g>
    </>
  );
};

const PortalArt: React.FC<{frame: number}> = ({frame}) => {
  const scan = frame * 1.25;
  return (
    <>
      <Backdrop id="s02" mood="violet" />
      <g data-layer="background">
        <path d="M0 1007Q132 930 271 1009T548 1008T829 973T1080 1011V1322H0Z" fill="#102E2F" />
        <Mangrove x={44} y={1193} scale={0.9} sway={-10} color="#21473D" />
        <Mangrove x={1034} y={1167} scale={0.92} sway={12} color="#285141" />
        <path d="M0 1160Q188 1080 359 1152T720 1121T1080 1142V1457H0Z" fill="#10383A" />
      </g>
      <g data-layer="midground">
        <Portal id="s02" x={705} y={838} frame={frame + 254} size={1.02} openFrom={0.2} />
        <path d="M278 850Q428 701 563 739T676 792" fill="none" stroke="#66E2D6" strokeOpacity="0.6" strokeWidth="4" strokeDasharray="10 15" />
        <g transform="translate(273 927)">
          <path d="M-43 343L-19 -20L0 -143L24 -20L51 343" fill="none" stroke="#C7B999" strokeWidth="9" strokeLinecap="round" />
          <path d="M-31 247H41M-25 152H34M-18 58H28M-12 -35H23" stroke="#E3D7B8" strokeWidth="7" />
          <path d="M-3 -139Q18 -177 53 -151Q25 -120 -3 -139Z" fill="#57D7CF" stroke="#10232C" strokeWidth="6" />
          <circle cx="25" cy="-151" r="8" fill="#E5C56F" />
          <g transform={`rotate(${scan} 25 -151)`}>
            <path d="M25 -151L235 -261A232 232 0 0 1 221 -38Z" fill="#58D7D0" fillOpacity="0.09" />
            <path d="M25 -151A215 215 0 0 1 221 -38" fill="none" stroke="#69DED4" strokeOpacity="0.62" strokeWidth="4" strokeDasharray="9 11" />
          </g>
          <path d="M-78 349H91" stroke="#CBB98A" strokeWidth="12" strokeLinecap="round" />
        </g>
        <g transform="translate(260 1321)">
          <rect x="-104" y="-78" width="208" height="88" rx="14" fill="#132A34" stroke="#6BCFC8" strokeWidth="4" />
          <text x="0" y="-44" textAnchor="middle" fill="#C2DCD3" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="15" fontWeight="800" letterSpacing="2">SUNGAI MUSI</text>
          <path d="M-73 -23H-40L-24 -41L-1 -7L18 -30L37 -20L71 -20" fill="none" stroke="#76E7D9" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="70" cy="-20" r="5" fill="#F2CC7A" />
        </g>
      </g>
      <g data-layer="foreground">
        <path d="M0 1375Q202 1319 378 1371T737 1349T1080 1373V1535H0Z" fill="#0A2C34" />
        <path d="M0 1420Q225 1369 438 1414T839 1391T1080 1417" fill="none" stroke="#55C7BD" strokeOpacity="0.42" strokeWidth="5" />
        <g fill="#B8E9D0" opacity="0.64">
          {Array.from({length: 8}, (_, index) => (
            <circle key={`firefly-${index}`} cx={443 + index * 70} cy={1287 + Math.sin(frame * 0.06 + index) * 18} r={3 + (index % 3)} />
          ))}
        </g>
      </g>
    </>
  );
};

const MedicalArt: React.FC<{frame: number}> = ({frame}) => {
  const progress = clampProgress(frame, 38, 188);
  const points = [
    [716, 600],
    [764, 612 + progress * 4],
    [812, 626 + progress * 8],
    [860, 644 + progress * 16],
    [908, 662 + progress * 26],
    [956, 674 + progress * 30],
  ];

  const path = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  return (
    <>
      <Backdrop id="s03" mood="moss" />
      <g data-layer="background">
        <circle cx="489" cy="1045" r="338" fill="#C9D5A1" fillOpacity="0.045" />
        <path d="M0 1207Q187 1141 377 1203T754 1180T1080 1215V1505H0Z" fill="#0E2B2A" fillOpacity="0.82" />
        <path d="M104 1290Q270 1242 411 1284M726 1271Q870 1228 1004 1271" fill="none" stroke="#91B78E" strokeOpacity="0.23" strokeWidth="4" />
      </g>
      <g data-layer="midground">
        <g data-chart="simulation">
          <rect x="682" y="497" width="316" height="302" rx="22" fill="#0C1D21" fillOpacity="0.94" stroke="#9EB78B" strokeOpacity="0.75" strokeWidth="3" />
          <text x="708" y="542" fill="#D6DFC5" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="16" fontWeight="800" letterSpacing="2.2">INDEKS • SIMULASI</text>
          {[0, 1, 2, 3].map((line) => <path key={`grid-${line}`} d={`M716 ${590 + line * 36}H965`} stroke="#B1C6AD" strokeOpacity="0.15" strokeWidth="2" />)}
          <path d="M716 580V720H966" fill="none" stroke="#8EA7A0" strokeWidth="3" />
          <path d={path} fill="none" stroke="#E4BF63" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          {points.map(([cx, cy], index) => <circle key={`point-${index}`} cx={cx} cy={cy} r="6" fill="#F2D58D" stroke="#514832" strokeWidth="3" />)}
          <text x="716" y="758" fill="#96D9CB" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="21" fontWeight="800">100</text>
          <text x="923" y="758" fill="#E7C66F" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="21" fontWeight="800">42</text>
        </g>
        <g transform="translate(483 1062)" data-dish="penicillium-culture">
          <ellipse cx="0" cy="55" rx="296" ry="85" fill="#02090B" fillOpacity="0.44" />
          <ellipse cy="0" rx="280" ry="99" fill="#C6D9C4" fillOpacity="0.14" stroke="#D1D8B6" strokeWidth="9" />
          <ellipse cy="-9" rx="250" ry="78" fill="#AAC49F" fillOpacity="0.12" stroke="#76A99B" strokeWidth="5" />
          <ellipse cx="-6" cy="-10" rx="113" ry="47" fill="#C0D184" fillOpacity="0.42" stroke="#C9DB8D" strokeOpacity="0.82" strokeWidth="4" />
          <path d="M-94 -16Q-63 -76 -21 -51Q10 -92 31 -46Q81 -71 92 -6Q61 38 -5 31Q-73 35 -94 -16Z" fill="#99B96C" fillOpacity="0.77" />
          <path d="M-38 -35L-63 -67M-8 -32L4 -79M19 -25L52 -63M-36 4L-70 28M5 1L28 36M39 -3L79 16" stroke="#D8E7A1" strokeOpacity="0.76" strokeWidth="6" strokeLinecap="round" />
          {Array.from({length: 16}, (_, index) => {
            const angle = (index * Math.PI * 2) / 16;
            const rx = 206 + (index % 2) * 18;
            const ry = 57 + (index % 3) * 8;
            const cx = Math.cos(angle) * rx;
            const cy = Math.sin(angle) * ry;
            return (
              <g key={`bacteria-${index}`} transform={`translate(${cx} ${cy}) rotate(${index * 31})`}>
                <rect x="-13" y="-4" width="26" height="8" rx="4" fill={index % 2 ? '#D77F68' : '#E4A079'} stroke="#593E37" strokeWidth="2" />
              </g>
            );
          })}
        </g>
        <g fill="#DCE7AE" opacity="0.7">
          {Array.from({length: 7}, (_, index) => (
            <circle key={`spore-${index}`} cx={352 + index * 36 + Math.sin(frame * 0.04 + index) * 11} cy={874 - ((frame * 0.58 + index * 23) % 180)} r={4 + (index % 3)} />
          ))}
        </g>
      </g>
      <g data-layer="foreground">
        <path d="M116 1398Q278 1353 438 1395M618 1399Q798 1353 978 1393" fill="none" stroke="#74A892" strokeOpacity="0.33" strokeWidth="5" />
        <g transform="translate(484 1247)">
          <rect x="-114" y="-23" width="228" height="48" rx="24" fill="#11231F" stroke="#CAD696" strokeOpacity="0.82" strokeWidth="3" />
          <text x="0" y="8" textAnchor="middle" fill="#E1E6C5" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="19" fontWeight="800" letterSpacing="1.1">PENICILLIUM</text>
        </g>
      </g>
    </>
  );
};

const FurnaceArt: React.FC<{frame: number}> = ({frame}) => {
  const heat = 0.82 + Math.sin(frame * 0.12) * 0.1;
  const sparks = Array.from({length: 17}, (_, index) => ({
    x: 465 + ((index * 53) % 165),
    y: 988 - ((frame * (1.15 + (index % 3) * 0.21) + index * 43) % 355),
    r: 2.5 + (index % 3),
  }));
  const pourProgress = clampProgress(frame, 54, 122);
  return (
    <>
      <Backdrop id="s04" mood="forge" />
      <g data-layer="background">
        <path d="M0 1287Q203 1210 374 1270T746 1250T1080 1282V1510H0Z" fill="#151C22" />
        <path d="M0 1375Q221 1337 434 1376T859 1354T1080 1382" fill="none" stroke="#C1744C" strokeOpacity="0.28" strokeWidth="5" />
        <ellipse cx="509" cy="1240" rx="344" ry="250" fill="#FF783C" fillOpacity={0.04 + heat * 0.025} filter="url(#s04-glow)" />
      </g>
      <g data-layer="midground">
        <path d="M200 1337V793Q200 568 445 498Q683 566 683 793V1337Z" fill="#68372F" stroke="#170F14" strokeWidth="18" strokeLinejoin="round" />
        <path d="M230 809Q234 613 445 553Q647 612 653 809" fill="none" stroke="#B76B4B" strokeOpacity="0.7" strokeWidth="9" />
        {Array.from({length: 4}, (_, row) => (
          <g key={`brick-course-${row}`} stroke="#351D20" strokeWidth="6" opacity="0.84">
            <path d={`M221 ${850 + row * 94}H662`} />
            <path d={`M${315 + (row % 2) * 42} ${850 + row * 94}V${940 + row * 94}`} />
            <path d={`M${506 - (row % 2) * 42} ${850 + row * 94}V${940 + row * 94}`} />
          </g>
        ))}
        <path d="M316 1285V875Q316 714 445 714Q573 714 573 875V1285Z" fill="#17181C" stroke="#E3844F" strokeWidth="14" />
        <path d="M340 1240Q370 1133 413 1090Q435 1036 458 1085Q520 1073 551 1240Z" fill="#EE663B" stroke="#FFB45F" strokeWidth="8" />
        <path d="M376 1238Q414 1163 445 1182Q488 1137 527 1238Z" fill="#FFD279" />
        <ellipse cx="445" cy="1277" rx="137" ry="31" fill="#FF9E51" fillOpacity={0.28 * heat} filter="url(#s04-glow)" />
        <path d={`M458 1242Q${468 + pourProgress * 44} 1298 523 1351`} fill="none" stroke="#FFAA5B" strokeOpacity={0.18 + pourProgress * 0.7} strokeWidth="17" strokeLinecap="round" />
        <path d={`M458 1242Q${468 + pourProgress * 44} 1298 523 1351`} fill="none" stroke="#FFE8A0" strokeOpacity={0.45 + pourProgress * 0.48} strokeWidth="5" strokeLinecap="round" />
        <g transform="translate(544 1371)">
          <path d="M-95 -7Q-79 39 0 43Q79 39 95 -7Z" fill="#293139" stroke="#D7B375" strokeWidth="6" />
          <ellipse cy="-7" rx="95" ry="22" fill="#E09A58" stroke="#F3CF83" strokeWidth="6" />
          <ellipse cy="-8" rx="66" ry="13" fill="#F5B550" fillOpacity="0.9" />
        </g>
        {sparks.map((spark, index) => (
          <g key={`spark-${index}`} opacity={0.5 + (index % 3) * 0.12}>
            <path d={`M${spark.x} ${spark.y}l${(index % 3) - 1} ${-10 - (index % 3) * 3}`} stroke="#FFB05D" strokeWidth={spark.r} strokeLinecap="round" />
            <circle cx={spark.x} cy={spark.y} r={spark.r * 0.65} fill="#FFE28C" />
          </g>
        ))}
      </g>
      <g data-layer="foreground">
        <g transform="translate(842 651)">
          <path d="M-12 0V170" stroke="#E5D2A2" strokeOpacity="0.38" strokeWidth="2" />
          <text x="0" y="0" fill="#F4C47B" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="18" fontWeight="800" letterSpacing="2">SUHU TANUR</text>
          <text x="0" y="57" fill="#FFF0D1" fontFamily="Fraunces Variable, Georgia, serif" fontSize="47" fontWeight="700">1.500°C</text>
          <path d="M0 78H176" stroke="#E9A663" strokeOpacity="0.54" strokeWidth="2" />
          <text x="0" y="113" fill="#E0D1B4" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="15" fontWeight="700">BESI MURNI</text>
          <text x="0" y="148" fill="#F1BE78" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="25" fontWeight="800">≈1.538°C</text>
        </g>
        <path d="M239 1428H839" stroke="#B86C4B" strokeOpacity="0.35" strokeWidth="5" />
      </g>
    </>
  );
};

const SteamshipArt: React.FC<{frame: number}> = ({frame}) => {
  const reveal = clampProgress(frame, 0, 108);
  const scale = 0.91 + reveal * 0.13;
  const y = 1121 - reveal * 34;
  return (
    <>
      <Backdrop id="s05" mood="ocean" />
      <g data-layer="background">
        <circle cx="800" cy="698" r="128" fill="#F2C47D" fillOpacity="0.12" />
        <circle cx="800" cy="698" r="78" fill="#F6D8A1" fillOpacity="0.18" />
        <path d="M0 1016Q197 933 379 1003T746 981T1080 1005V1296H0Z" fill="#102F3E" />
        <path d="M0 1108Q190 1054 377 1101T761 1083T1080 1104V1497H0Z" fill="#0B4252" />
      </g>
      <g data-layer="midground">
        <path d="M76 1105Q251 1054 414 1093M690 1085Q853 1042 1011 1090" fill="none" stroke="#80C7C5" strokeOpacity="0.22" strokeWidth="4" />
        <path d="M154 785Q274 730 398 783M728 822Q868 770 983 810" fill="none" stroke="#D6E4D4" strokeOpacity="0.12" strokeWidth="26" strokeLinecap="round" />
        <Steamship x={540} y={y} scale={scale} frame={frame} outriggers />
      </g>
      <g data-layer="foreground">
        <WaterSurface id="s05" frame={frame} top={1218} color="#95DCD0" />
        <path d="M115 1348Q285 1294 447 1338M632 1350Q809 1307 990 1345" fill="none" stroke="#C4E7D6" strokeOpacity="0.28" strokeWidth="5" />
        <g transform="translate(104 1384)">
          <rect width="206" height="48" rx="24" fill="#0B1A23" fillOpacity="0.76" stroke="#D5B17A" strokeOpacity="0.78" strokeWidth="2" />
          <text x="103" y="31" textAnchor="middle" fill="#F0D39E" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="16" fontWeight="800" letterSpacing="2">REKAAN • 1509</text>
        </g>
      </g>
    </>
  );
};

const Lighthouse: React.FC<{x: number; y: number; frame: number}> = ({x, y, frame}) => {
  const angle = Math.sin(frame * 0.024) * 17;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-67 343L-45 20H45L67 343Z" fill="#D7C9A6" stroke="#18252A" strokeWidth="10" />
      <path d="M-54 136H54M-61 232H61" stroke="#53676A" strokeWidth="15" />
      <rect x="-59" y="-27" width="118" height="58" rx="7" fill="#DDE1D1" stroke="#15252D" strokeWidth="8" />
      <path d="M-69 -27L0 -96L69 -27Z" fill="#B85E4B" stroke="#15232A" strokeWidth="8" />
      <circle cy="1" r="20" fill="#FFF0B2" filter="url(#s06-glow)" />
      <g transform={`rotate(${angle} 0 1)`} opacity="0.29">
        <path d="M0 1L-526 -217L-525 -94Z" fill="#FFE4A0" />
        <path d="M0 1L526 -217L525 -94Z" fill="#FFE4A0" />
      </g>
    </g>
  );
};

const PortArt: React.FC<{frame: number}> = ({frame}) => {
  return (
    <>
      <Backdrop id="s06" mood="harbor" />
      <g data-layer="background">
        <circle cx="206" cy="697" r="112" fill="#FFC977" fillOpacity="0.16" />
        <path d="M0 995Q171 914 344 984T713 962T1080 989V1317H0Z" fill="#253941" />
        <path d="M0 1093H1080V1202H0Z" fill="#1B3038" />
        <path d="M0 1161H1080" stroke="#D0B58A" strokeOpacity="0.36" strokeWidth="5" />
        <path d="M71 1098V810H108V1098M91 835H318M303 834V1097M112 835L275 943" fill="none" stroke="#B99B69" strokeOpacity="0.75" strokeWidth="11" strokeLinejoin="round" />
        <path d="M355 1098V757H387V1098M371 778H548M533 778V1096M391 779L513 882" fill="none" stroke="#A9B7AC" strokeOpacity="0.62" strokeWidth="9" strokeLinejoin="round" />
      </g>
      <g data-layer="midground">
        <WaterSurface id="s06" frame={frame} top={1172} color="#B2DDD0" />
        <Lighthouse x={821} y={799} frame={frame} />
        <WoodenShip x={283} y={1194} scale={0.61} frame={frame} />
        <Steamship x={726} y={1191} scale={0.65} frame={frame} />
      </g>
      <g data-layer="foreground">
        <path d="M0 1313H1080V1424Q807 1386 553 1427T0 1417Z" fill="#34454A" stroke="#122028" strokeWidth="7" />
        <path d="M0 1357H1080M170 1316V1419M380 1315V1419M592 1315V1419M801 1315V1414" stroke="#C2BDA9" strokeOpacity="0.29" strokeWidth="4" />
        <g transform="translate(841 1368)">
          <rect x="-130" y="-46" width="260" height="60" rx="14" fill="#13232B" stroke="#E4BC74" strokeWidth="3" />
          <text x="0" y="-8" textAnchor="middle" fill="#F1D9A7" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="18" fontWeight="800" letterSpacing="1.8">1509 • SKENARIO</text>
        </g>
      </g>
    </>
  );
};

const CeasefireArt: React.FC<{frame: number}> = ({frame}) => {
  const progress = clampProgress(frame, 18, 150);
  const x = (1 - progress) * (1 - progress) * 777 + 2 * (1 - progress) * progress * 542 + progress * progress * 360;
  const y = (1 - progress) * (1 - progress) * 1002 + 2 * (1 - progress) * progress * 483 + progress * progress * 832;
  const flareEnd = clampProgress(frame, 150, 177);
  return (
    <>
      <Backdrop id="s07" mood="ocean" />
      <g data-layer="background">
        <path d="M0 1003Q179 940 366 1004T747 983T1080 1007V1322H0Z" fill="#102E3B" />
        <path d="M0 1114Q186 1057 392 1110T804 1090T1080 1115V1473H0Z" fill="#0A3E4B" />
        <path d="M540 520V1094" stroke="#A5D7CC" strokeOpacity="0.12" strokeWidth="3" strokeDasharray="12 17" />
      </g>
      <g data-layer="midground">
        <WaterSurface id="s07" frame={frame} top={1199} color="#A2DDD0" />
        <WoodenShip x={265} y={1194} scale={0.6} frame={frame} />
        <Steamship x={827} y={1184} scale={0.66} frame={frame} />
        <path d="M777 1002Q651 435 360 832" fill="none" stroke="#FFD274" strokeOpacity="0.2" strokeWidth="5" strokeDasharray="10 18" />
        <path d="M777 1002Q651 435 360 832" fill="none" stroke="#F5BD69" strokeOpacity={0.14 + progress * 0.42} strokeWidth="3" />
        <circle cx="360" cy="832" r={40 + flareEnd * 37} fill="none" stroke="#FFD47B" strokeOpacity={flareEnd * 0.52} strokeWidth="4" />
        <Flare x={x} y={y} frame={frame} scale={0.9} />
        <g transform="translate(120 570)">
          <text x="0" y="0" fill="#F7F1E4" fontFamily="Fraunces Variable, Georgia, serif" fontSize="42" fontWeight="700">SUAR</text>
          <path d="M0 18H201" stroke="#DFAE64" strokeWidth="3" />
          <text x="0" y="49" fill="#C4D4D0" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="16" fontWeight="700" letterSpacing="1.8">BUKAN PELURU</text>
        </g>
        <path d="M539 1118V1200M564 1118V1200" stroke="#E3C990" strokeOpacity="0.63" strokeWidth="4" strokeDasharray="8 8" />
      </g>
      <g data-layer="foreground">
        <path d="M86 1437Q245 1390 410 1428M674 1437Q834 1392 1001 1430" fill="none" stroke="#7CCFC8" strokeOpacity="0.35" strokeWidth="5" />
      </g>
    </>
  );
};

const LoopArt: React.FC<{frame: number}> = ({frame}) => {
  const fadeOut = 1 - clampProgress(frame, 100, 220) * 0.94;
  const pulse = clampProgress(frame, 262, 292);
  const ringOpacity = Math.max(0.06, fadeOut * (1 - pulse) + pulse * 0.68);
  const ringScale = 0.72 + pulse * 0.32;
  return (
    <>
      <Backdrop id="s08" mood="midnight" />
      <g data-layer="background">
        <path d="M0 1162Q180 1099 379 1161T785 1139T1080 1170V1487H0Z" fill="#0B252E" />
        <path d="M0 1325Q204 1275 411 1320T819 1297T1080 1332V1520H0Z" fill="#081B23" />
      </g>
      <g data-layer="midground">
        <Portal id="s08" x={725} y={793} frame={frame * 0.35} size={0.84 * ringScale} openFrom={0.45} opacity={ringOpacity} rotationOffset={-329 * 0.35 * 0.42} />
        <g transform={`translate(520 1008) rotate(${Math.sin(frame * 0.022) * 1.1})`}>
          <path d="M-343 -231L-119 -266L103 -222L342 -263V226L112 267L-111 223L-343 263Z" fill="#D7C69B" stroke="#17252C" strokeWidth="12" strokeLinejoin="round" />
          <path d="M-119 -266V223M103 -222V267" stroke="#938262" strokeWidth="6" strokeDasharray="13 9" />
          <path d="M-301 -184Q-244 -118 -266 -41T-218 139Q-178 169 -143 190M-78 -205Q-37 -124 -68 -35T-35 179M144 -173Q202 -113 181 -18T241 163" fill="none" stroke="#6D9688" strokeWidth="7" />
          <path d="M-286 80Q-205 13 -140 74T12 42T143 70T290 18" fill="none" stroke="#A96C50" strokeWidth="8" strokeDasharray="15 11" />
          <path d="M-34 -96L0 -155L32 -97L94 -88L48 -43L58 20L0 -10L-58 20L-48 -43L-94 -88Z" fill="#E6BD70" stroke="#77573E" strokeWidth="5" />
          <text x="-284" y="-182" fill="#32443D" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="25" fontWeight="800" letterSpacing="2">MUSI</text>
          <text x="131" y="205" fill="#46574B" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="16" fontWeight="800" letterSpacing="1.7">SKENARIO</text>
          <g transform={`translate(-168 -50) scale(${0.7 + pulse * 0.48})`} opacity={0.35 + pulse * 0.6}>
            <circle r="18" fill="#D08A54" fillOpacity="0.65" />
            <circle r="49" fill="none" stroke="#7E9A73" strokeWidth="5" />
            <circle r="85" fill="none" stroke="#7E9A73" strokeOpacity="0.62" strokeWidth="4" />
          </g>
        </g>
        <Steamship x={819} y={1224} scale={0.39} frame={frame} />
      </g>
      <g data-layer="foreground">
        <path d="M126 1434Q276 1393 427 1431M652 1436Q809 1392 965 1433" fill="none" stroke="#6CB3A9" strokeOpacity="0.27" strokeWidth="4" />
        <g transform="translate(772 1385)" opacity={0.54 + pulse * 0.35}>
          <rect x="-105" y="-54" width="210" height="62" rx="14" fill="#0E242D" stroke="#6ECFC3" strokeWidth="3" />
          <path d="M-75 -24H-44L-25 -37L-1 -13L22 -34L42 -22H74" fill="none" stroke="#80E0CB" strokeWidth="4" />
          <circle cx="69" cy="-22" r="5" fill="#F2C779" />
          <text x="0" y="-64" textAnchor="middle" fill="#C5D8CE" fontFamily="DM Sans Variable, Arial, sans-serif" fontSize="12" fontWeight="800" letterSpacing="2">RADAR</text>
        </g>
      </g>
    </>
  );
};

const ArtById: Record<ArtId, React.FC<{frame: number}>> = {
  hook: HookArt,
  portal: PortalArt,
  medical: MedicalArt,
  furnace: FurnaceArt,
  steamship: SteamshipArt,
  port: PortArt,
  ceasefire: CeasefireArt,
  loop: LoopArt,
};

export const SceneArtwork: React.FC<ArtProps> = ({scene, frame}) => {
  const Art = ArtById[scene.art];
  return (
    <g data-art={scene.art} data-scene={scene.id}>
      <Art frame={frame} />
    </g>
  );
};
