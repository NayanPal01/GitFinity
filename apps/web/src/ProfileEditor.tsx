import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Plus, X } from "lucide-react";
import { errorMessage, type Details, type Profile } from "./profile";

export function ProfileEditor({ profile, close, save }: {
  profile: Profile;
  close: () => void;
  save: (data: Details) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [skills, setSkills] = useState(profile.skills);
  const [entry, setEntry] = useState("");
  const [bio, setBio] = useState(profile.bio);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  function collectSkills() {
    const result = [...skills];
    for (const value of entry.split(",").map(s => s.trim()).filter(Boolean)) {
      if (!result.some(item => item.toLowerCase() === value.toLowerCase())) result.push(value);
    }
    if (result.length > 12 || result.some(v => v.length > 30)) {
      setError("Add up to 12 skills, each at most 30 characters.");
      return null;
    }
    setSkills(result);
    setEntry("");
    setError("");
    return result;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const list = collectSkills();
    if (!list || busy) return;
    const values = new FormData(event.currentTarget);
    const field = (key: string) => String(values.get(key) ?? "").trim();
    const linkedin = field("linkedin");
    if (linkedin && !/^https:\/\/(www\.)?linkedin\.com\/in\/[\w%-]+\/?$/i.test(linkedin)) {
      setError("Use a LinkedIn profile URL like https://www.linkedin.com/in/your-name.");
      return;
    }
    setBusy(true);
    try {
      await save({ displayName: field("displayName"), profession: field("profession"),
        location: field("location"), availability: field("availability"), bio: bio.trim(),
        website: field("website"), linkedin, showGithub: values.has("github"), skills: list });
      close();
    } catch (e) { setError(errorMessage(e)); setBusy(false); }
  }

  return <dialog className="profile-editor" aria-labelledby="edit-title" ref={dialog}
    onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <form onSubmit={submit}>
      <div className="editor-top">
        <h2 id="edit-title">Edit profile</h2>
        <button type="button" disabled={busy} onClick={close} aria-label="Close editor"><X size={19} /></button>
      </div>
      <div className="edit-fields" inert={busy}>
        <label>Display name<input name="displayName" maxLength={64} defaultValue={profile.displayName} placeholder={profile.handle}/></label>
        <label>Profession<input name="profession" maxLength={80} defaultValue={profile.profession} placeholder="Frontend developer"/></label>
        <label>Location<input name="location" maxLength={80} defaultValue={profile.location} placeholder="City or region"/></label>
        <label>Availability<select name="availability" defaultValue={profile.availability}>
          <option value="">Hide availability</option>
          {["Open to work", "Open to collaborate", "Open to mentoring", "Unavailable"].map(v => <option key={v}>{v}</option>)}
        </select></label>
        <label className="wide"><span>Bio <em>{bio.length}/500</em></span>
          <textarea rows={3} maxLength={500} value={bio} onChange={e => setBio(e.target.value)} placeholder="What do you build?"/>
        </label>
        <div className="wide">
          <label htmlFor="skill">Skills <em>{skills.length}/12</em></label>
          <div className="skill-entry">
            <input id="skill" placeholder="Enter skills separated by commas" value={entry} maxLength={400}
              onChange={e => setEntry(e.target.value)} onKeyDown={e => {
                if (e.key === "Enter" || e.key === ",") { e.preventDefault(); collectSkills(); }
              }} />
            <button type="button" onClick={collectSkills} aria-label="Add skill"><Plus size={19}/></button>
          </div>
          <div className="tags">{skills.map(skill => <button key={skill} type="button"
            aria-label={"Remove " + skill} onClick={() => setSkills(skills.filter(v => v !== skill))}>{skill} <X size={13}/></button>)}</div>
        </div>
        <label>Website<input name="website" type="url" pattern="https://.+" maxLength={500} placeholder="https://example.com" defaultValue={profile.website}/></label>
        <label>LinkedIn<input name="linkedin" type="url" maxLength={500} placeholder="https://linkedin.com/in/…" defaultValue={profile.linkedin}/></label>
        <label className="wide github-switch">Show my GitHub link
          <input type="checkbox" role="switch" name="github" defaultChecked={!!profile.github}/>
        </label>
      </div>
      <div className="editor-bottom">
        {error && <p role="alert">{error}</p>}
        <div><span>{profile.isPublic ? "Changes will be public." : "Your profile stays private."}</span>
          <button className="primary" disabled={busy}><Check size={17}/>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </div>
    </form>
  </dialog>;
}
