import type { ButtonHTMLAttributes, ReactElement } from "react";

export default function SpecularButton(props: ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: "sm" | "md" | "lg";
  radius?: number;
  tint?: string;
  tintOpacity?: number;
  baseColor?: string;
  lineColor?: string;
  idleIntensity?: number;
  thickness?: number;
}): ReactElement;
