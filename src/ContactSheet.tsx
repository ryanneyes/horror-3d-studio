import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { loadFont } from '@remotion/fonts';

loadFont({
  family: 'Fredoka',
  url: staticFile('fonts/Fredoka-Bold.ttf'),
  weight: '300 700',
  display: 'block',
});

/**
 * QA contact sheet — 12 key frames (1 per shot, at each shot's peak-zoom moment)
 * laid out 4×3 with SH labels. Rendered as its own still (`contact-sheet`).
 */
const SHOT_IDS = ['SH01', 'SH02', 'SH03', 'SH04', 'SH05', 'SH06', 'SH07', 'SH08', 'SH09', 'SH10', 'SH11', 'SH12'];

export const ContactSheet: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#111318' }}>
      {SHOT_IDS.map((id, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        return (
          <div
            key={id}
            style={{
              position: 'absolute',
              left: col * 270,
              top: row * 480,
              width: 270,
              height: 480,
              overflow: 'hidden',
              boxShadow: 'inset 0 0 0 2px #111318',
            }}
          >
            <Img
              src={staticFile(`qa/fixed/${id}.png`)}
              style={{ width: 270, height: 480, objectFit: 'cover', display: 'block' }}
            />
            <div
              style={{
                position: 'absolute',
                left: 8,
                top: 8,
                fontFamily: 'Fredoka',
                fontWeight: 700,
                fontSize: 22,
                color: '#FFFFFF',
                backgroundColor: 'rgba(0,0,0,0.65)',
                borderRadius: 8,
                padding: '3px 10px',
                lineHeight: 1.3,
              }}
            >
              {id}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
