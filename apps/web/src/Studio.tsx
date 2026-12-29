import { useState } from "react";
import { Check, Dice5, RotateCcw, Save } from "lucide-react";
import { Backdrop } from "./Backdrop";
import { Sprite } from "./Sprite";
import { type Avatar, decodeAvatar, initial, palettes, shuffle, storageKey, styles } from "./avatar";

function load() {
  try { return decodeAvatar(localStorage.getItem(storageKey)); }
  catch { return null; }
}
const labels = { skin: "Skin tone", hair: "Hair color", hoodie: "Hoodie color" };

export function Studio({ account, onSave, published }: {
  account?: Avatar | null;
  onSave?: (avatar: Avatar) => Promise<void>;
  published?: boolean;
}) {
  const [local] = useState(load);
  const [saved, setSaved] = useState(onSave ? account : local);
  const [busy, setBusy] = useState(false);
  const [avatar, setAvatar] = useState(saved ?? initial);
  const [message, setMessage] = useState("");
  function change(next: Avatar) {
    setMessage("");
    setAvatar(next);
  }
  async function save() {
    if (onSave) {
      setBusy(true);
      try {
        await onSave(avatar);
        setSaved(avatar);
        setMessage("Avatar saved to your profile.");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Save failed. Please retry.");
      } finally { setBusy(false); }
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(avatar));
      setSaved(avatar);
      setMessage("Avatar saved in this browser.");
    } catch {
      setMessage("Couldn't save. Allow site storage and try again.");
    }
  }
  return <>
    <main>
      <h1>Avatar studio</h1>
      <p>{onSave ? "Choose your look for your profile." : "Choose your look for your first workspace."}</p>
      <div className="studio">
        <section className="stage" aria-label="Avatar preview">
          <Backdrop />
          <div className="character"><Sprite avatar={avatar} /></div>
          <span className="level">LVL 1 <b>·</b> 0 XP</span>
        </section>
        <section className="controls" aria-label="Customize avatar" inert={busy}>
          <div className="tools">
            <h2>Customize</h2>
            <button onClick={() => change(shuffle())}><Dice5 size={17}/>Randomize</button>
          </div>
          <fieldset>
            <legend>Hairstyle</legend>
            <div className="styles">
              {styles.map((name, style) => <button key={name} aria-label={name} title={name}
                aria-pressed={avatar.style === style} onClick={() => change({ ...avatar, style })}>
                <Sprite avatar={{ ...avatar, style }} portrait />
              </button>)}
            </div>
          </fieldset>
          {(Object.keys(palettes) as (keyof typeof palettes)[]).map(key =>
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
          {onSave && local && !saved && <button className="use-look" onClick={() => change(local)}>
            Use this browser’s saved look
          </button>}
          <div className="actions">
            <button aria-label="Reset changes" title="Reset changes" onClick={() => change(saved ?? initial)}><RotateCcw size={18}/></button>
            <button disabled={busy} onClick={save}><Save size={18}/>{busy ? "Saving…" : "Save avatar"}</button>
          </div>
          <small role="status">{message || (published ? "Saving updates your public profile." : onSave ? "Your avatar syncs across devices." : "Your look saves to this browser only.")}</small>
        </section>
      </div>
    </main>
  </>;
}
