import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Dice5, RotateCcw, Save } from "lucide-react";
import { Backdrop } from "./Backdrop";
import { AvatarFields } from "./AvatarFields";
import { AvatarPicker } from "./AvatarPicker";
import FuseButton from "./bits/FuseButton";
import LatticeLoader from "./bits/LatticeLoader";
import { SlatBackground } from "./SlatBackground";
import { Sprite } from "./Sprite";
import { type Avatar, decodeAvatar, initial, shuffle, storageKey } from "./avatar";

function load() {
  try { return decodeAvatar(localStorage.getItem(storageKey)); }
  catch { return null; }
}

export function Studio({ account, onSave, published }: {
  account?: Avatar | null;
  onSave?: (avatar: Avatar) => Promise<void>;
  published?: boolean;
}) {
  const [local] = useState(load);
  const [saved, setSaved] = useState(onSave ? account : local);
  const [busy, setBusy] = useState(false);
  const [avatar, setAvatar] = useState(() => {
    const look = !onSave && new URLSearchParams(location.hash.slice(1)).get("look");
    return (look && decodeAvatar(look)) || saved || initial;
  });
  const [message, setMessage] = useState("");
  const reduced = useReducedMotion();
  const [previous, setPrevious] = useState(avatar);
  const [revision, setRevision] = useState(0);
  function change(next: Avatar) {
    setRevision(n => n + 1);
    setMessage("");
    setAvatar(next);
  }
  async function save() {
    setRevision(n => n + 1);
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
      if (location.hash.startsWith("#look=")) history.replaceState(null, "", location.pathname);
      setSaved(avatar);
      setMessage("Avatar saved in this browser.");
    } catch {
      setMessage("Couldn't save. Allow site storage and try again.");
    }
  }
  return <>
    <main className="studio-page">
      <SlatBackground/>
      <h1>Avatar studio</h1>
      <p>{onSave ? "Choose your look for your profile." : "Choose your look for your first workspace."}</p>
      <div className="studio">
        <section className="stage" aria-label="Avatar preview">
          <Backdrop />
          <div className="character">
            <motion.div key={JSON.stringify(avatar)} initial={reduced ? false : { scale: .88 }}
              animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 440, damping: 17 }}>
              <Sprite avatar={avatar} />
            </motion.div>
          </div>
          <span className="level">LVL 1 <b>·</b> 0 XP</span>
        </section>
        <section className="controls" aria-label="Customize avatar" inert={busy}>
          <div className="tools">
            <h2>Customize</h2>
            <FuseButton key={revision} label="Randomize" doneLabel="Randomized" icon={<Dice5 size={17}/>}
              onCommit={() => { setPrevious(avatar); setAvatar(shuffle()); setMessage(""); }}
              onUndo={() => setAvatar(previous)}/>
          </div>
          <AvatarPicker avatar={avatar} change={change}/>
          <AvatarFields avatar={avatar} change={change}/>
          {onSave && local && !saved && <button className="use-look" onClick={() => change(local)}>
            Use this browser’s saved look
          </button>}
          <div className="actions">
            <button aria-label="Reset changes" title="Reset changes" onClick={() => change(saved ?? initial)}><RotateCcw size={18}/></button>
            <button disabled={busy} onClick={save}>{busy ? <LatticeLoader label="Saving" cellSize={4} showTimer={false}/>
              : <><Save size={18}/>Save avatar</>}</button>
          </div>
          <small role="status">{message || (published ? "Saving updates your public profile." : onSave ? "Your avatar syncs across devices." : "Your look saves to this browser only.")}</small>
        </section>
      </div>
    </main>
  </>;
}
