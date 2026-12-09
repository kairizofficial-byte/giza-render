// Satu komposisi per film: Piramida Agung Giza (9:16 vertikal, 60 FPS).
import React from "react";
import { Composition } from "remotion";
import { FilmShort, FILM_FRAMES, FILM_W, FILM_H } from "./videos/giza/Film";

export const RemotionRoot: React.FC = () => (
  <Composition id="Film" component={FilmShort} durationInFrames={FILM_FRAMES} fps={60} width={FILM_W} height={FILM_H} />
);
