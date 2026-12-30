import { Check } from "lucide-react";
import { Sprite } from "./Sprite";
import { type Avatar, palettes, styles } from "./avatar";

const labels = { skin: "Skin tone", hair: "Hair color", hoodie: "Hoodie color" };

export function AvatarFields({ avatar, change, preview = false }: {
  avatar: Avatar; change: (next: Avatar) => void; preview?: boolean;
}) {
  const colors: (keyof typeof palettes)[] = preview ? ["hoodie"] : ["skin", "hair", "hoodie"];
  return <>
    <fieldset>
      <legend>Hairstyle</legend>
      <div className="styles">
        {styles.map((name, style) => <button key={name} aria-label={name} title={name}
          aria-pressed={avatar.style === style} onClick={() => change({ ...avatar, style })}>
          <Sprite avatar={{ ...avatar, style }} portrait />
        </button>)}
      </div>
    </fieldset>
    {colors.map(key =>
      <fieldset key={key}>
        <legend>{labels[key]}</legend>
        <div className="swatches">
          {Object.entries(palettes[key]).map(([name, color], index) =>
            <button key={name} title={name} aria-label={name}
              aria-pressed={avatar[key] === index} onClick={() => change({ ...avatar, [key]: index })}>
              <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill={color} /></svg>
              {avatar[key] === index && <Check size={16} strokeWidth={3}/>}
            </button>)}
        </div>
      </fieldset>
    )}
  </>;
}
