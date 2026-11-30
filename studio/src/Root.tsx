import React from "react";
import { Composition } from "remotion";
import { TulipShort, TULIP_FRAMES } from "./videos/tulip/Tulip";
import { LocalizeBookShort, LB_FRAMES } from "./videos/localizebook/LocalizeBook";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="TulipShort"
      component={TulipShort}
      durationInFrames={TULIP_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="LocalizeBookShort"
      component={LocalizeBookShort}
      durationInFrames={LB_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
