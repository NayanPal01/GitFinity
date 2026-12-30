import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Copy, Eye, GitBranch, Globe, Link2, LockKeyhole,
  MapPin, Pencil, Shirt, Sparkles, UserRound, X, House, FolderOpen } from "lucide-react";
import { initial } from "./avatar";
import { Backdrop } from "./Backdrop";
import { Sprite } from "./Sprite";
import { Studio } from "./Studio";
import { ProfileEditor } from "./ProfileEditor";
import { Room } from "./room/Room";
import { Showcase } from "./room/Showcase";
import RubberSegment from "./bits/RubberSegment";
import { type Profile, type Changes, errorMessage, ownerPath, update } from "./profile";

function Card({ data, customize, edit, openProjects }: {
  data: Profile; customize?: () => void; edit?: () => void; openProjects: () => void;
}) {
  const links = [
    { label: "GitHub", url: data.github ? "https://github.com/" + encodeURIComponent(data.github) : "", icon: GitBranch },
    { label: "Website", url: data.website, icon: Globe },
    { label: "LinkedIn", url: data.linkedin, icon: Link2 },
  ].filter(link => link.url.startsWith("https://"));
  return <article className="identity">
    <div className="showcase">
      <div className="stage" role="img" aria-label={"Pixel avatar of " + data.handle}>
        <Backdrop />
        <div className="character"><Sprite avatar={data.avatar ?? initial} /></div>
      </div>
      <div className="rank">
        <div><Sparkles size={17}/> Level 1 <span>Beginner</span><b>0 / 100 XP</b></div>
        <progress value={0} max={100} aria-label="Level progress" />
        {customize && <button onClick={customize}><Shirt size={17}/>Customize avatar<ChevronRight size={17}/></button>}
      </div>
    </div>
    <div className="details">
      <div className="handle">@{data.handle}</div>
      <h1>{data.displayName || data.handle}</h1>
      {data.profession && <p className="profession">{data.profession}</p>}
      {(data.location || data.availability) && <div className="meta">
        {data.location && <span><MapPin size={15}/>{data.location}</span>}
        {data.availability && <span className="available">{data.availability}</span>}
      </div>}
      {(data.bio || edit) && <section>
        <h2>About</h2>
        {data.bio ? <p className="bio">{data.bio}</p> :
          <button className="prompt" onClick={edit}>Introduce yourself and what you build <ArrowUpRight size={16}/></button>}
      </section>}
      {(!!data.skills.length || edit) && <section>
        <h2>Skills</h2>
        {data.skills.length ? <div className="tags">{data.skills.map(v => <span key={v}>{v}</span>)}</div> :
          <button className="prompt" onClick={edit}>Add your skills <ArrowUpRight size={16}/></button>}
      </section>}
      {(!!links.length || edit) && <section><h2>Links</h2>
        {links.length ? <div className="profile-links">{links.map(({ label, url, icon: Icon }) =>
          <a href={url} key={label} target="_blank" rel="noopener noreferrer nofollow ugc"><Icon size={16}/>{label}<ArrowUpRight size={14}/></a>)}</div> :
          <button className="prompt" onClick={edit}>Connect GitHub, LinkedIn or your website <ArrowUpRight size={16}/></button>}
      </section>}
      {!!data.projects?.length && <section>
        <button onClick={openProjects}><FolderOpen size={16}/>Featured projects ({data.projects.length})</button>
      </section>}
    </div>
  </article>;
}

export function ProfilePage({ visitor, owner }: { visitor?: string; owner?: string }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failure, setFailure] = useState("");
  const [tab, setTab] = useState<"profile" | "studio" | "room">("profile");
  const [preview, setPreview] = useState(false);
  const [showcase, setShowcase] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let latest = 0;
    async function load() {
      const version = ++latest;
      try {
        const url = visitor ? "/api/v1/users/" + encodeURIComponent(visitor) : ownerPath;
        const res = await fetch(url, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]) });
        if (!res.ok) throw new Error(res.status === 404 ? "Profile unavailable" : "Please reload to check your session.");
        const data: Profile = await res.json();
        if (owner && owner !== data.handle) throw new Error("Your account changed. Please reload.");
        if (version === latest && !controller.signal.aborted) {
          setProfile(data);
          setFailure("");
        }
      } catch (error) {
        if (controller.signal.aborted || version !== latest) return;
        setProfile(null);
        setFailure(errorMessage(error));
      }
    }
    void load();
    const refresh = () => { if (visitor && !document.hidden) void load(); };
    document.addEventListener("visibilitychange", refresh);
    return () => { controller.abort(); document.removeEventListener("visibilitychange", refresh); };
  }, [visitor, owner]);

  useEffect(() => {
    document.title = visitor && profile ? (profile.displayName || profile.handle) + " · GitFinity"
      : tab === "studio" ? "Avatar studio · GitFinity" : tab === "room" ? "Room · GitFinity" : "Profile · GitFinity";
    return () => { document.title = "Avatar studio · GitFinity"; };
  }, [profile, visitor, tab]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5200);
    return () => clearTimeout(timer);
  }, [notice]);

  if (failure) return <main className="workspace"><h1>{failure}</h1>
    <p>{visitor ? "This page may be private or unavailable." : "No changes were made."}</p>
    <button onClick={() => location.reload()}>Reload</button></main>;
  if (!profile) return <main><div className="profile-skeleton" role="status" aria-label="Loading profile"/></main>;
  const canEdit = !!owner && !preview;
  const url = location.origin + "/u/" + profile.handle;
  async function save(changes: Changes) {
    if (!profile?.revision || saving) throw new Error("Reload before saving.");
    setSaving(true);
    try { setProfile(await update(profile.revision, changes)); }
    finally { setSaving(false); }
  }
  async function visibility(isPublic: boolean) {
    try {
      await save({ isPublic });
      setPreview(false);
      setNotice(isPublic ? "Profile published. Your link is ready." : "Profile is private. The public link is off.");
    } catch (e) { setNotice(errorMessage(e)); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(url); setNotice("Profile link copied."); }
    catch { setNotice("Copy your profile link from the address bar after opening it."); }
  }
  const edit = () => setEditing(true);
  return <>
    <nav className={canEdit ? "switcher owner-tabs" : "switcher"} aria-label="Workspace">
      <RubberSegment aria-label="Workspace view" value={tab} onChange={setTab} disabled={saving} size="lg"
        items={[
          { value: "profile", label: "Profile", icon: <UserRound size={16}/> },
          { value: "room", label: "Room", icon: <House size={16}/> },
          ...canEdit ? [{ value: "studio" as const, label: "Avatar studio", icon: <Shirt size={16}/> }] : [],
        ]} />
    </nav>
    {tab === "studio" ? <Studio account={profile.avatar} published={profile.isPublic} onSave={avatar => save({ avatar })}/> :
      <main className="workspace">
        {owner && <div className="profile-toolbar">
          {preview ? <button onClick={() => setPreview(false)} disabled={saving}><ArrowLeft size={16}/>Exit preview</button> :
            <div className="visibility">{profile.isPublic ? <><Globe size={16}/>Public profile</> : <><LockKeyhole size={16}/>Private profile</>}</div>}
          <div>
            {preview ? <span className="visibility"><Eye size={16}/>Visitor preview</span> : <>
              <button onClick={() => setPreview(true)}><Eye size={16}/>Preview</button>
              {tab === "profile" && <button className="primary" onClick={edit}><Pencil size={15}/>Edit profile</button>}
            </>}
          </div>
        </div>}
        {tab === "room" ?
          <Room profile={profile} owner={canEdit} openProjects={() => setShowcase(true)}
            openAvatar={() => setTab(canEdit ? "studio" : "profile")}/> :
          <Card data={profile} customize={canEdit ? () => setTab("studio") : undefined}
            edit={canEdit ? edit : undefined} openProjects={() => setShowcase(true)}/>}
        {owner && <aside className="share-bar">
          {profile.isPublic ? <>
            <a href={url} target="_blank" rel="noopener noreferrer">/u/{profile.handle}<ArrowUpRight size={16}/></a>
            <div>
              <button onClick={copy}><Copy size={16}/>Copy link</button>
              <button disabled={saving} onClick={() => visibility(false)}><LockKeyhole size={15}/>{saving ? "Saving…" : "Make private"}</button>
            </div>
          </> : preview ? <>
            <p>Publishing shares your profile, room and featured projects at <b>/u/{profile.handle}</b>.</p>
            <button className="primary" disabled={saving} onClick={() => visibility(true)}><Globe size={16}/>{saving ? "Publishing…" : "Publish profile"}</button>
          </> : <>
            <p>Only you can see this profile. Preview it before sharing.</p>
            <button onClick={() => setPreview(true)}>Review & publish <ChevronRight size={16}/></button>
          </>}
        </aside>}
      </main>}
    {showcase && <Showcase projects={profile.projects ?? []} published={!!profile.isPublic}
      close={() => setShowcase(false)} save={canEdit ? projects => save({ projects }) : undefined}/>}
    {editing && <ProfileEditor profile={profile} close={() => setEditing(false)} save={async changes => {
      await save(changes);
      setNotice("Profile saved.");
    }}/>}
    {notice && <div role="status" className="toast">{/saved|copied|published|private/.test(notice) && <Check size={16}/>}{notice}
      <button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16}/></button></div>}
  </>;
}
