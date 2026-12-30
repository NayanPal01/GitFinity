export default function FuseButton(props: {
  label: string; doneLabel: string; icon: import("react").ReactNode; disabled?: boolean;
  onCommit: () => void; onUndo: () => void; undoWindow?: number; size?: "sm" | "md" | "lg";
}): import("react").ReactElement;
