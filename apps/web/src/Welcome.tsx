import { useRef, useState, type ReactNode } from "react";
import { ArrowRight, FolderCode, LockKeyhole, Send, Shirt, X } from "lucide-react";
import { Scene } from "./room/Scene";
import { Sprite } from "./Sprite";
import { decodeAvatar, initial, storageKey } from "./avatar";
import { Skyline } from "./Skyline";
import github from "./mark-github.svg";

export function GitHubButton({ busy, signIn }: { busy: boolean; signIn: () => void }) {
  return <button className="login" onClick={signIn} disabled={busy}>
    <img alt="" src={github} width="19" height="19" />
    {busy ? "Connecting…" : "Sign in with GitHub"}
  </button>;
}

export function SessionLoader() {
  return <main className="session-loader" role="status" aria-label="Checking sign-in">
    <Sprite avatar={initial} />
    <div aria-hidden="true"><i/><i/><i/></div>
  </main>;
}

export function Welcome({ brand, account, notice, children }: {
  brand: ReactNode; account: ReactNode; notice: ReactNode; children: ReactNode;
}) {
  const guide = useRef<HTMLDialogElement>(null);
  const showGuide = () => guide.current?.showModal();
  const [avatar] = useState(() => {
    try { return decodeAvatar(localStorage.getItem(storageKey)); }
    catch { return null; }
  });

  return <div className="welcome">
    <Skyline />
    <header>
      {brand}
      {account ?? <nav aria-label="Explore">
        <button onClick={showGuide} aria-haspopup="dialog">How it works</button>
        <a href="https://github.com/NayanPal01/GitFinity" target="_blank" rel="noopener noreferrer"
          aria-label="View GitFinity source on GitHub" title="View source on GitHub">
          <img src={github} alt="" width="21" height="21"/>
        </a>
      </nav>}
    </header>
    {notice}
    <main>
      <div className="intro">
        {account ? <>
          <h1>Make it yours.</h1>
          {children}
        </> : <>
          <h1>Your code.<br/><span>Your world.</span></h1>
          <p>Create a pixel avatar, showcase your projects, and share your own little corner of the web.</p>
        </>}
      </div>
      {!account && <div className="welcome-actions">
        <div>{children}<a href="/studio">Try avatar studio <ArrowRight size={17}/></a></div>
        <small><LockKeyhole size={13}/> Your profile stays private until you publish.</small>
      </div>}
      <div className="room-preview" role="group" aria-label="Try the starter room">
        <Scene avatar={avatar} onProjects={showGuide} laptopLabel="How projects work"
          avatarLabel={account ? "How avatars work" : "Open avatar studio"}
          onAvatar={account ? showGuide : () => location.assign("/studio")} />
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
