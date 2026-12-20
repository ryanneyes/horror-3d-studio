import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';

const palette: Record<string, {top: string; bottom: string; accent: string}> = {
  bedroom: {top: '#121a2a', bottom: '#334355', accent: '#f5b976'},
  studio: {top: '#27334f', bottom: '#4b5273', accent: '#e8bd59'},
  morning: {top: '#8ca8bd', bottom: '#dfc7a2', accent: '#fff0c9'},
};
export const SceneIllustration: React.FC<{visualKey: string; sceneIndex: number; localFrame: number}> = ({visualKey, sceneIndex, localFrame}) => {
  const t = localFrame / 60;
  const mood = visualKey === 'layered_cutaway' || visualKey === 'comparison_labels' ? palette.studio : visualKey === 'airflow_solution' || visualKey === 'outro' ? palette.morning : palette.bedroom;
  const mosquitoX = 700 + Math.sin(t * 1.8 + sceneIndex) * 68;
  const mosquitoY = 800 + Math.sin(t * 2.4 + 0.8) * 45;
  const wing = Math.sin(t * 28) * 18;
  const fanRotation = t * 7;
  const isSkin = visualKey === 'layered_cutaway' || visualKey === 'xray_abdomen';
  const isCompare = visualKey === 'comparison_labels' || visualKey === 'silhouette_compare';
  const isFan = visualKey === 'airflow_solution' || visualKey === 'outro';
  return <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="scene-bg" x1="0" x2="0" y1="0" y2="1"><stop stopColor={mood.top}/><stop offset="1" stopColor={mood.bottom}/></linearGradient>
      <radialGradient id="lamp"><stop stopColor="#fff0c9" stopOpacity=".8"/><stop offset="1" stopColor="#f5b976" stopOpacity="0"/></radialGradient>
      <linearGradient id="soil" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#c78168"/><stop offset="1" stopColor="#71473e"/></linearGradient>
      <filter id="softGlow"><feGaussianBlur stdDeviation="8" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect width="1080" height="1920" fill="url(#scene-bg)" />
    <circle cx="890" cy="265" r="390" fill="url(#lamp)" opacity={isFan ? '.55' : '.28'} />
    {isSkin ? <g transform="translate(105 700)">
      <path d="M40 110 Q380 65 850 105 L850 270 L40 270Z" fill="#eaa98e" stroke="#ffd4bd" strokeWidth="8"/>
      <path d="M40 270 L850 270 L850 510 L40 510Z" fill="#bd6458" stroke="#de8e72" strokeWidth="5"/>
      <path d="M40 510 L850 510 L850 700 L40 700Z" fill="#e8b66c" stroke="#f3d191" strokeWidth="5"/>
      {Array.from({length: 14}, (_, i) => <circle key={i} cx={100 + i * 54} cy={365 + Math.sin(i * 4) * 55} r={12 + (i % 3) * 4} fill={i % 2 ? '#68d69c' : '#99ecc4'} opacity=".85" />)}
      <text x="60" y="60" fill="#fff" fontSize="36" fontFamily="sans-serif">KULIT · ILUSTRASI SKEMATIK</text>
    </g> : null}
    {isCompare ? <g>
      {[0,1].map((i) => <g key={i} transform={`translate(${190 + i * 390} 720)`}>
        <ellipse cx="160" cy="390" rx="150" ry="230" fill={i ? '#ded9cb' : '#243047'} stroke="#e8edf2" strokeOpacity=".42" strokeWidth="4" />
        <circle cx="160" cy="150" r="92" fill={i ? '#c99170' : '#d7aa88'} />
        <text x="160" y="690" textAnchor="middle" fill="#fff" fontSize="48" fontWeight="700">{i ? 'GOLONGAN A' : 'GOLONGAN O'}</text>
      </g>)}
    </g> : null}
    {!isSkin && !isCompare ? <g>
      <rect x="120" y="1160" width="840" height="380" rx="34" fill="#5c4035" stroke="#b28b69" strokeWidth="14" />
      <rect x="145" y="1100" width="790" height="90" rx="30" fill="#dbcab0" />
      <rect x="160" y="1230" width="360" height="236" rx="30" fill="#242c3d" />
      <rect x="540" y="1230" width="360" height="236" rx="30" fill="#e6e2d8" />
      <circle cx="330" cy="1300" r="74" fill="#c78c6a"/><ellipse cx="330" cy="1450" rx="130" ry="90" fill="#192333"/>
      <circle cx="710" cy="1300" r="74" fill="#d1a080"/><ellipse cx="710" cy="1450" rx="130" ry="90" fill="#e6e2d8"/>
      <path d="M0 1540 H1080 V1920 H0Z" fill="#152030" opacity=".65" />
      {visualKey === 'co2_plume' || visualKey === 'antenna_radar' ? <g fill="none" stroke="#7edcff" strokeWidth="7" opacity=".78">{[0,1,2,3].map((i)=><path key={i} d={`M${430 + i*55} 1190 C${360+i*45} 950 ${520+i*30} 850 ${670+i*24} 740`} strokeDasharray="12 18" />)}</g> : null}
    </g> : null}
    {isFan ? <g transform={`translate(825 1120) rotate(${fanRotation * 20})`}>
      <circle r="100" fill="#dfeaf0" fillOpacity=".16" stroke="#e6f1f6" strokeWidth="14" />
      {[0,1,2].map((i)=><ellipse key={i} cx="0" cy="-52" rx="20" ry="48" fill="#cfe7f2" opacity=".78" transform={`rotate(${i*120})`} />)}
      <circle r="18" fill="#f0f4f6"/><path d="M0 105 V390 M-58 390 H58" stroke="#dfeaf0" strokeWidth="22" strokeLinecap="round" />
      <path d="M-155 -20 C-260 -90 -280 -150 -350 -180 M-145 25 C-270 45 -295 100 -365 110" fill="none" stroke="#9eddf7" strokeWidth="9" strokeDasharray="24 18" opacity=".7" />
    </g> : null}
    {visualKey === 'airflow_dodge' ? <g fill="none" stroke="#9eddf7" strokeWidth="9" strokeDasharray="18 16" opacity=".75">{[0,1,2,3].map((i)=><path key={i} d={`M${250+i*170} 1250 C${330+i*150} 980 ${200+i*190} 800 ${500+i*95} 620`} />)}</g> : null}
    <g transform={`translate(${mosquitoX} ${mosquitoY})`}>
      <ellipse cx="0" cy="0" rx="68" ry="24" fill="#252c32" stroke="#aab7ba" strokeWidth="5" />
      <circle cx="69" cy="0" r="18" fill="#273036"/><path d="M84 0 L140 -5" stroke="#252c32" strokeWidth="6"/>
      <path d="M-18 2 Q-74 70 -122 112 M2 8 Q-12 82 -34 126 M35 6 Q86 65 120 105" fill="none" stroke="#202a30" strokeWidth="7" strokeLinecap="round"/>
      <ellipse cx="-28" cy={-52 + wing} rx="52" ry="13" fill="#c8ebf0" fillOpacity=".42" stroke="#e0f5f7" strokeOpacity=".7" strokeWidth="3" transform={`rotate(-25 ${-28} ${-52+wing})`} />
      <ellipse cx="-7" cy={52 - wing} rx="52" ry="13" fill="#c8ebf0" fillOpacity=".34" stroke="#e0f5f7" strokeOpacity=".65" strokeWidth="3" transform={`rotate(25 -7 ${52-wing})`} />
      {visualKey === 'xray_abdomen' ? <ellipse cx="-32" cy="0" rx="34" ry="18" fill="#fff066" filter="url(#softGlow)" opacity=".9"/> : null}
    </g>
    {visualKey === 'thermal_fresnel' ? <ellipse cx="365" cy="1300" rx="190" ry="310" fill="none" stroke="#ff713f" strokeWidth="24" opacity=".48" filter="url(#softGlow)"/> : null}
    {sceneIndex === 0 ? <g><text x="540" y="400" textAnchor="middle" fill="#fff" fontSize="64" fontWeight="800" fontFamily="sans-serif" letterSpacing="4">KENAPA NYAMUK</text><text x="540" y="480" textAnchor="middle" fill="#facc15" fontSize="60" fontWeight="800" fontFamily="sans-serif">SELALU MILIH KAMU?</text></g> : null}
    <rect y="0" width="1080" height="1920" fill="none" stroke="#ffffff" strokeOpacity=".06" strokeWidth="3" />
  </svg>;
};
