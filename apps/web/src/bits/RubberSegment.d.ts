export default function RubberSegment<T extends string>(props: {
  "aria-label": string; value: T; onChange: (value: T) => void; disabled?: boolean; size?: "sm" | "md" | "lg";
  items: { value: T; label: string; icon?: import("react").ReactNode }[];
}): import("react").ReactElement;
