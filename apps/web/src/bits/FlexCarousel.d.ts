import type { ReactElement, Ref } from "react";

export type CarouselHandle = { step(delta: 1 | -1): void };

export default function FlexCarousel(props: {
  ref?: Ref<CarouselHandle>;
  items: { src: string; title: string; alt?: string }[];
  label?: string;
  preset?: "liquid" | "ribbon" | "vortex" | "arch";
  intro?: "rise" | "bloom" | "spin" | "deal" | "none";
  fit?: "natural" | "portrait" | "square" | "landscape";
  cardHeight?: number;
  radius?: number;
  bend?: number;
  gap?: number;
  squeeze?: number;
  focusOnClick?: boolean;
  captureWheel?: boolean;
  captions?: boolean;
  onChange?: (index: number) => void;
  onSelect?: (index: number) => void;
  onUnavailable?: () => void;
}): ReactElement;
