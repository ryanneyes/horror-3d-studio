import React from 'react';
import { Composition } from 'remotion';
import { COMPOSITION_ID, EPISODE } from './episodes/ep01_turtle_town/timeline.generated';
import { TurtleTownEpisode } from './episodes/ep01_turtle_town/Episode';
import { ContactSheet } from './ContactSheet';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id={COMPOSITION_ID}
        component={TurtleTownEpisode}
        durationInFrames={EPISODE.totalFrames}
        fps={EPISODE.fps}
        width={EPISODE.width}
        height={EPISODE.height}
      />
      {/* QA contact sheet: 12 key stills (1 per shot) at peak-zoom moments */}
      <Composition
        id="contact-sheet"
        component={ContactSheet}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1440}
      />
    </>
  );
};
