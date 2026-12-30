import * as RadioGroup from "@radix-ui/react-radio-group";
import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { type Avatar, initial } from "./avatar";
import { Sprite } from "./Sprite";

const presets = [
  { name: "Indigo", look: initial },
  { name: "Ember", look: { style: 3, hair: 2, skin: 2, hoodie: 3 } },
  { name: "Mint", look: { style: 2, hair: 1, skin: 4, hoodie: 2 } },
  { name: "Frost", look: { style: 1, hair: 4, skin: 0, hoodie: 1 } },
  { name: "Sunny", look: { style: 0, hair: 3, skin: 3, hoodie: 4 } },
  { name: "Lilac", look: { style: 3, hair: 5, skin: 5, hoodie: 5 } },
];

export function AvatarPicker({ avatar, change }: { avatar: Avatar; change: (avatar: Avatar) => void }) {
  const reduced = useReducedMotion();
  const selected = presets.find(({ look }) => look.hair === avatar.hair && look.skin === avatar.skin
    && look.hoodie === avatar.hoodie && look.style === avatar.style);
  return <div className="avatar-picker">
    <span>Quick looks</span>
    <RadioGroup.Root aria-label="Quick looks" orientation="horizontal" value={selected?.name ?? ""}
      onValueChange={name => {
        const preset = presets.find(item => item.name === name);
        if (preset) change(preset.look);
      }}>
      {presets.map(({ name, look }) => <RadioGroup.Item key={name} value={name} title={name}
        aria-label={name + " look"} asChild>
        <motion.button type="button" whileTap={reduced ? undefined : { scale: .9 }}
          whileHover={reduced ? undefined : { y: -3 }}>
          <Sprite avatar={look} portrait/>
          <RadioGroup.Indicator asChild>
            <motion.span initial={reduced ? false : { scale: .5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 410, damping: 19 }}>
              <Check size={12} strokeWidth={3}/>
            </motion.span>
          </RadioGroup.Indicator>
        </motion.button>
      </RadioGroup.Item>)}
    </RadioGroup.Root>
  </div>;
}
