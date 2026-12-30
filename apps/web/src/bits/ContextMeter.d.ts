export default function ContextMeter(props: {
  title: string; limit: number; unit: string; width?: number; surfaceColor?: string; color?: string;
  items: { label: string; tokens: number; color?: string }[];
}): import("react").ReactElement;
