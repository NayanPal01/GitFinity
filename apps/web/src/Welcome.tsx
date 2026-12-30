import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Dice5, FolderCode, LockKeyhole, Send, Shirt, X } from "lucide-react";
import { Scene } from "./room/Scene";
import { AvatarFields } from "./AvatarFields";
import { Sprite } from "./Sprite";
import { decodeAvatar, initial, shuffle, storageKey } from "./avatar";
import { SlatBackground } from "./SlatBackground";
import LatticeLoader from "./bits/LatticeLoader";
import SpecularButton from "./bits/SpecularButton";
import github from "./mark-github.svg";

const StarterLooks = lazy(() => import("./StarterLooks"));

export function GitHubButton({ landing, busy, signIn }: { landing: boolean; busy: boolean; signIn: () => void }) {
  if (landing) return <SpecularButton size="md" radius={12} tint="#7346da" tintOpacity={1}
    baseColor="#ab88ff" lineColor="#ffffff" idleIntensity={0.65} thickness={1.5}
    onClick={signIn} disabled={busy} aria-busy={busy}>
    <img alt="" src={github} width="19" height="19" />
    {busy ? "Connecting…" : "Get started with GitHub"}
  </SpecularButton>;
  return <button className="login" onClick={signIn} disabled={busy}>
    <img alt="" src={github} width="19" height="19" />
    {busy ? "Connecting…" : "Sign in with GitHub"}
  </button>;
}

export function SessionLoader() {
  return <main className="session-loader">
    <Sprite avatar={initial} />
    <LatticeLoader label="Checking sign-in" showTimer={false} />
  </main>;
}

export function Welcome({ brand, account, notice, children }: {
  brand: ReactNode; account: ReactNode; notice: ReactNode; children: ReactNode;
}) {
  const guide = useRef<HTMLDialogElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const showGuide = () => guide.current?.showModal();
  const [saved] = useState(() => {
    try { return decodeAvatar(localStorage.getItem(storageKey)) ?? initial; }
    catch { return initial; }
  });
  const [avatar, setAvatar] = useState(saved);
  const studio = avatar === saved ? "/studio" : "/studio#look=" + encodeURIComponent(JSON.stringify(avatar));

  return <div className="welcome">
    <header>
      {brand}
      {account ?? <nav aria-label="Explore">
        <button className="guide-link" onClick={showGuide} aria-haspopup="dialog">How it works</button>
        <a className="room-link" href="#room">Room preview</a>
        <a className="source-link" href="https://github.com/NayanPal01/GitFinity" target="_blank" rel="noopener noreferrer"
          aria-label="View GitFinity source on GitHub" title="View source on GitHub">
          <img src={github} alt="" width="16" height="16"/><span>GitHub</span>
        </a>
        <a className="studio-link" href={studio}>Open studio <ArrowUpRight size={15}/></a>
      </nav>}
    </header>
    {notice}
    <main>
      <div className="intro">
        <SlatBackground/>
        {account ? <>
          <h1>Make it yours.</h1>
          {children}
        </> : <>
          <a className="room-badge" href="#room"><b>Level 1</b>Twilight room <ArrowRight size={14}/></a>
          <h1>Your code.<br/>Your world.</h1>
          <p>Create a pixel avatar, showcase your projects, and share your own little corner of the web.</p>
          <div className="welcome-actions">
            {children}<a href={studio}>Try avatar studio <ArrowRight size={17}/></a>
          </div>
          <small><LockKeyhole size={13}/> Your profile stays private until you publish.</small>
        </>}
      </div>
      {!account && <Suspense fallback={<div className="starter-looks" aria-busy="true"/>}>
        <StarterLooks onTry={look => {
          setAvatar(look);
          room.current?.focus({ preventScroll: true });
          room.current?.scrollIntoView({ block: "start" });
        }}/>
      </Suspense>}
      <div ref={room} id="room" className="room-preview" role="group" aria-label="Try the starter room" tabIndex={-1}>
        <div className="room-window">
          <div className="window-bar"><span aria-hidden="true"/><h2>Room preview</h2></div>
          <Scene avatar={avatar} onProjects={showGuide} laptopLabel="How projects work"
            avatarLabel={account ? "How avatars work" : "Open avatar studio"}
            onAvatar={account ? showGuide : () => location.assign(studio)} />
        </div>
        {!account && <div className="look-panel">
          <div className="window-bar"><h2>Avatar studio</h2>
            <button onClick={() => setAvatar(shuffle())} aria-label="Randomize look" title="Randomize look"><Dice5 size={17}/></button>
          </div>
          <div className="look-controls">
            <AvatarFields avatar={avatar} change={setAvatar} preview/>
            <a href={studio}>Continue in studio <ArrowRight size={15}/></a>
          </div>
        </div>}
      </div>
    </main>
    <dialog ref={guide} className="welcome-guide" aria-labelledby="guide-heading">
      <div><h2 id="guide-heading">How GitFinity works</h2>
        <button aria-label="Close guide" onClick={() => guide.current?.close()}><X size={19}/></button>
      </div>
      <ol>
        <li><Shirt/><div><h3>Pick your look</h3>
          <p>Try the studio as a guest. Save your avatar in this browser and bring it into your profile after signing in.</p></div></li>
        <li><FolderCode/><div><h3>Show what you build</h3>
          <p>Sign in with GitHub and choose a username. Open the laptop in your room to feature up to three projects.</p></div></li>
        <li><Send/><div><h3>Share when you’re ready</h3>
          <p>Preview your profile, room, and projects together. Publish them with one link or keep them private.</p></div></li>
      </ol>
    </dialog>
  </div>;
}
