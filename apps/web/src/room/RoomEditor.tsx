import { useEffect, useRef, useState } from "react";
import { Check, LockKeyhole, Monitor, RotateCcw, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { Profile } from "../profile";
import { Scene } from "./Scene";
import { Twilight } from "./Twilight";
import { starter, sameLayout, writeLayout, type Layout, type Decoration } from "./inventory";
import lamp from "./assets/brass-floor-lamp.png";
import chair from "./assets/02_swivel_office_chair.png";
import plant from "./assets/18_potted_monstera.png";
import "./editor.css";

const decorations = [
  { id: "lamp", name: "Brass floor lamp", art: <img src={lamp} alt=""/> },
  { id: "garland", name: "String lights", art: <svg viewBox="0 0 50 42" aria-hidden="true">
    <path d="M2 8Q25 34 48 8" stroke="#c79884" strokeWidth="2" fill="none"/>
    {[11,18,21,18,11].map((y,i) => <rect key={i} x={3+i*10} y={y} width="5" height="7" fill="#ffe6a1"/>)}
  </svg> },
  { id: "sign", name: "Code sign", art: <svg viewBox="0 0 42 42" aria-hidden="true">
    <rect x="4" y="6" width="34" height="30" fill="#46336a" stroke="#a885db" strokeWidth="2"/>
    <path d="M15 16l-5 5 5 5m12-10 5 5-5 5m-4-12-4 14" stroke="#ecc6ff" strokeWidth="2.5" fill="none"/>
  </svg> },
] as const;

export function RoomEditor({ profile, current, close }: {
  profile: Profile; current: Layout; close: (result?: Layout) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(current);
  const [error, setError] = useState("");
  const reduced = useReducedMotion();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function finish(result?: Layout) {
    ref.current?.close();
    close(result);
  }
  function toggle(id: Decoration) {
    setError("");
    setDraft(before => ({ ...before, [id]: !before[id] }));
  }
  function save() {
    try { writeLayout(profile.handle, draft); }
    catch {
      setError("Couldn’t save here. Allow browser storage and try again.");
      return;
    }
    finish(draft);
  }
  return <dialog ref={ref} className="room-editor" aria-labelledby="room-editor-title"
    aria-describedby="local-only" onCancel={event => { event.preventDefault(); finish(); }}>
    <div className="room-editor-top">
      <h2 id="room-editor-title">Edit room</h2>
      <button aria-label="Close room editor" onClick={() => finish()}><X size={19}/></button>
    </div>
    <div className="room-editor-body">
      <div className="layout-preview" role="img" aria-label="Room preview">
        <Twilight><Scene avatar={profile.avatar} layout={draft} preview/></Twilight>
      </div>
      <section className="room-inventory" aria-labelledby="inventory-title">
        <h3 id="inventory-title">Inventory <span>{Object.values(draft).filter(Boolean).length} of 3 in room</span></h3>
        <p>Select decorations to store or restore them. The desk and laptop stay in place.</p>
        <div className="decoration-list">
          {decorations.map(({ id, name, art }) =>
            <button key={id} onClick={() => toggle(id)} aria-label={name} aria-pressed={draft[id]}>
              <span className="item-art">{art}</span>
              <span>{name}<small>{draft[id] ? "In room" : "Stored"}</small></span>
              <span className="item-check">{draft[id] && <motion.span
                initial={reduced ? false : {scale:.5}} animate={{scale:1}}
                transition={{type:"spring", stiffness:440, damping:17}}><Check size={16} strokeWidth={3}/></motion.span>}</span>
            </button>)}
        </div>
        <h4><LockKeyhole size={14}/>Level 2 rewards <span>100 XP</span></h4>
        <ul className="reward-list">
          <li><img src={chair} alt=""/>Office chair</li>
          <li><img src={plant} alt=""/>Monstera</li>
        </ul>
      </section>
    </div>
    <div className="room-editor-bottom">
      <p id="local-only"><Monitor size={15}/>This browser only. Visitors see the starter room.</p>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sameLayout(draft, starter)} onClick={() => {setError(""); setDraft(starter);}}>
          <RotateCcw size={15}/>Reset</button>
        <button onClick={() => finish()}>Cancel</button>
        <button className="primary" disabled={sameLayout(current,draft)} onClick={save}>Save room</button>
      </div>
    </div>
  </dialog>;
}
