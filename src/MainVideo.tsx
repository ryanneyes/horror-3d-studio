import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import storyboard from '../storyboard.json';
import tokens from '../design_tokens.json';
import {SceneIllustration} from './components/SceneIllustration';
import {DynamicSubtitle} from './components/DynamicSubtitle';
import {CalloutPill} from './components/CalloutPill';
import {ChannelBadge} from './components/ChannelBadge';
import {TargetRing} from './components/TargetRing';
import {WhipPanOverlay} from './components/WhipPanOverlay';

export type MainVideoProps = {hasBlenderPlate?: boolean; includeAudio?: boolean; blenderPlatePath?: string};

export const MainVideo: React.FC<MainVideoProps> = ({hasBlenderPlate = false, includeAudio = false, blenderPlatePath = 'blender_base.mp4'}) => {
  const frame = useCurrentFrame();
  const activeIndex = storyboard.shots.findIndex((shot) => frame >= shot.frameRange[0] && frame < shot.frameRange[1]);
  const shot = storyboard.shots[Math.max(0, activeIndex)];
  if (!shot) return <AbsoluteFill style={{background: '#111827'}} />;
  const [start, end] = shot.frameRange;
  const local = frame - start;
  const sceneIndex = Math.max(0, activeIndex);
  const allPhrases = storyboard.shots.flatMap((s) => s.subtitles);
  const pill = shot.pills[0];
  const ring = shot.rings.length > 0;
  const transitionStart = end - (tokens.motion.whipPan.durationFrames as number);
  const localOpacity = interpolate(local, [0, 8], [0.92, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{background: '#101825', opacity: localOpacity, overflow: 'hidden'}}>
    {hasBlenderPlate ? <OffthreadVideo src={staticFile(`renders/${blenderPlatePath}`)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover'}} /> : <SceneIllustration visualKey={shot.visualKey} sceneIndex={sceneIndex} localFrame={local} />}
    {includeAudio ? <>
      <Audio src={staticFile('assets/audio/vo_full.wav')} durationInFrames={storyboard.totalFrames} />
      <Audio src={staticFile('assets/audio/amb_bedroom_night.wav')} loop durationInFrames={storyboard.totalFrames} volume={0.075} />
      {storyboard.shots.flatMap((audioShot) => audioShot.sfxCues.map((cue, cueIndex) => {
        const sourceById: Record<string, {file: string; gain: number; duration: number}> = {
          sfx_buzz: {file: 'sfx_mosquito_buzz.wav', gain: 0.2, duration: 1.2},
          sfx_whip: {file: 'sfx_whip_whoosh.wav', gain: 0.25, duration: 0.75},
          sfx_slap: {file: 'sfx_hand_slap_miss.wav', gain: 0.32, duration: 0.6},
          sfx_blip: {file: 'sfx_pill_blip.wav', gain: 0.16, duration: 0.22},
        };
        const source = sourceById[cue.asset];
        if (!source) return null;
        const cueStart = audioShot.frameRange[0] + Math.round(cue.at_offset_sec * 60);
        return <Sequence key={`${audioShot.shotId}-${cueIndex}`} from={cueStart} durationInFrames={Math.round(source.duration * 60)}>
          <Audio src={staticFile(`assets/audio/${source.file}`)} volume={source.gain} />
        </Sequence>;
      }))}
    </> : null}
    {ring ? <TargetRing double={shot.rings[0].double} x={shot.visualKey === 'xray_abdomen' ? 570 : 720} y={shot.visualKey === 'xray_abdomen' ? 820 : 790} radius={shot.rings[0].radius * 600} /> : null}
    {pill ? <CalloutPill text={pill.text} startFrame={start + pill.localFrameStart} endFrame={start + pill.localFrameEnd} /> : null}
    <DynamicSubtitle phrases={allPhrases} bottomPx={455} />
    {shot.whipBlurOnExit ? <WhipPanOverlay startFrame={transitionStart} durationFrames={tokens.motion.whipPan.durationFrames as number} /> : null}
    <ChannelBadge accentBottom />
    <div style={{position: 'absolute', top: 112, left: 68, color: 'rgba(255,255,255,.62)', fontFamily: 'Inter, sans-serif', fontSize: 19, letterSpacing: '.12em', textTransform: 'uppercase'}}>SCIENCE · 3D EXPLAINER</div>
  </AbsoluteFill>;
};
