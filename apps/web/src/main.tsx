import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Check, Dice5, HardDrive, RotateCcw, Save } from "lucide-react";
import { Backdrop } from "./Backdrop";
import { Sprite } from "./Sprite";
import { type Avatar, decodeAvatar, initial, palettes, shuffle, storageKey, styles } from "./avatar";
import "@fontsource-variable/geist";
import "./style.css";

function load() {
  try { return decodeAvatar(localStorage.getItem(storageKey)); }
  catch { return null; }
}

const labels = { skin: "Skin tone", hair: "Hair color", hoodie: "Hoodie color" };

function Studio() {
  const [saved, setSaved] = useState(load);
  const [avatar, setAvatar] = useState(saved ?? initial);
  const [message, setMessage] = useState("");
  function change(next: Avatar) {
    setMessage("");
    setAvatar(next);
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(avatar));
      setSaved(avatar);
      setMessage("Avatar saved in this browser.");
    } catch {
      setMessage("Couldn't save. Allow site storage and try again.");
    }
  }
  return <>
    <header>
      <strong><svg aria-hidden="true" viewBox="0 0 36 20" fill="none" stroke="currentColor" strokeWidth="4">
        <path d="M15 7 10 2H5L2 5V15L5 18H10L26 2H31L34 5V15L31 18H26L21 13"/>
      </svg>GitFinity</strong>
      <span><HardDrive size={16} />Local preview</span>
    </header>
    <main>
      <h1>Avatar studio</h1>
      <p>Choose your look for your first workspace.</p>
      <div className="studio">
        <section className="stage" aria-label="Avatar preview">
          <Backdrop />
          <div className="character"><Sprite avatar={avatar} /></div>
          <span className="level">LVL 1 <b>·</b> 0 XP</span>
        </section>
        <section className="controls" aria-label="Customize avatar">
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
          <div className="actions">
            <button aria-label="Reset changes" title="Reset changes" onClick={() => change(saved ?? initial)}><RotateCcw size={18}/></button>
            <button onClick={save}><Save size={18}/>Save avatar</button>
          </div>
          <small role="status">{message || "Your look saves to this browser only."}</small>
        </section>
      </div>
    </main>
  </>;
}

createRoot(document.getElementById("root")!).render(<Studio />);
