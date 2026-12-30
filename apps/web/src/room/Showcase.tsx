import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, FolderOpen, Pencil, Plus, Trash2, X } from "lucide-react";
import { errorMessage, type Project } from "../profile";
import ContextMeter from "../bits/ContextMeter";

function ProjectLink({ href, label }: { href: string; label: string }) {
  if (!URL.canParse(href)) return null;
  const url = new URL(href);
  if (url.protocol !== "https:" || url.username || url.password) return null;
  return <a href={url.href} target="_blank" rel="noopener noreferrer nofollow ugc">
    {label} <span>{url.hostname}</span><ArrowUpRight size={14}/>
  </a>;
}

export function Showcase({ projects, save, published, close }: {
  projects: Project[];
  save?: (items: Project[]) => Promise<void>;
  published: boolean;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [remove, setRemove] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const project = editing === null ? undefined : projects[editing];

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    setError("");
    if (editing !== null) dialog.current?.querySelector("input")?.focus();
    else heading.current?.focus();
  }, [editing, remove]);

  function cancel() {
    if (busy) return;
    if (editing !== null || remove !== null) {
      setEditing(null);
      setRemove(null);
    } else {
      // Restore focus to the trigger while the dialog is still in the document.
      dialog.current?.close();
      close();
    }
  }

  async function commit(next: Project[]) {
    if (!save || busy) return;
    setError("");
    setBusy(true);
    try {
      await save(next);
      setEditing(null);
      setRemove(null);
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  function move(from: number, offset: number) {
    const next = projects.slice();
    const to = from + offset;
    [next[from], next[to]] = [next[to], next[from]];
    void commit(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing === null) return;
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "").trim();
    const item = { title: read("title"), description: read("description"), repository: read("repository"), demo: read("demo") };
    if (!item.title || !item.description) return setError("Enter a title and a description.");
    const next = projects.slice();
    next[editing] = item;
    void commit(next);
  }

  return <dialog className="showcase-dialog" ref={dialog} aria-labelledby="showcase-title"
    onCancel={e => { e.preventDefault(); cancel(); }}>
    <div className="showcase-top">
      <h2 tabIndex={-1} ref={heading} id="showcase-title">
        {editing !== null ? project ? "Edit project" : "Add project" : remove !== null ? "Remove project?" : "Featured projects"}
      </h2>
      <button onClick={cancel} disabled={busy} aria-label={editing !== null || remove !== null ? "Back to projects" : "Close projects"}><X size={18}/></button>
    </div>
    <div className="showcase-scroll" aria-busy={busy}>
      {save && editing === null && remove === null && <ContextMeter
        title="Featured projects" limit={3} unit="slots" width={420} surfaceColor="#202022" color="#fafafa"
        items={projects.map(item => ({ label: item.title, tokens: 1 }))} />}
      {save && <p className="sharing-note">{published ? "Saved changes are public." : "Only you can see these projects until you publish your profile."}</p>}
      {editing !== null && save ? <form onSubmit={submit}>
        <label>Project title<input name="title" required maxLength={60} defaultValue={project?.title}/></label>
        <label>Description<textarea name="description" rows={4} required maxLength={300}
          placeholder="What did you build, and what was your role?" defaultValue={project?.description}/></label>
        <label>Repository URL <span>Optional</span><input name="repository" type="url" pattern="https://.+" maxLength={500}
          placeholder="https://github.com/…" defaultValue={project?.repository}/></label>
        <label>Demo URL <span>Optional</span><input name="demo" type="url" pattern="https://.+" maxLength={500}
          placeholder="https://…" defaultValue={project?.demo}/></label>
        <div className="showcase-actions">
          <button type="button" disabled={busy} onClick={cancel}>Cancel</button>
          <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save project"}</button>
        </div>
      </form> : remove !== null && save ? <>
        <p>Remove “{projects[remove].title}” from your showcase? This won’t change the original repository.</p>
        <div className="showcase-actions">
          <button onClick={cancel} disabled={busy}>Keep project</button>
          <button className="remove" onClick={() => commit(projects.filter((_, i) => i !== remove))} disabled={busy}>Confirm removal</button>
        </div>
      </> : <>
        {!projects.length && <div className="empty-projects"><FolderOpen size={34}/>
          <p>{save ? "Feature up to three projects on your laptop." : "No projects have been featured yet."}</p></div>}
        {projects.map((item, i) => <article key={i} className="project">
          <h3>{item.title}</h3>
          <p>{item.description}</p>
          <div className="project-links">
            <ProjectLink label="Code" href={item.repository}/>
            <ProjectLink label="Demo" href={item.demo}/>
          </div>
          {save && <div className="manage-project">
            <button disabled={busy} aria-label={"Edit " + item.title} onClick={() => setEditing(i)}><Pencil size={15}/>Edit</button>
            <button disabled={busy} aria-label={"Remove " + item.title} onClick={() => setRemove(i)}><Trash2 size={15}/></button>
            {projects.length > 1 && <>
              <button aria-label={"Move " + item.title + " up"} disabled={busy || !i} onClick={() => move(i,-1)}><ArrowUp size={15}/></button>
              <button aria-label={"Move " + item.title + " down"} disabled={busy || i === projects.length - 1} onClick={() => move(i,1)}><ArrowDown size={15}/></button>
            </>}
          </div>}
        </article>)}
        {save && projects.length < 3 && <button className="primary add-work" disabled={busy}
          onClick={() => setEditing(projects.length)}><Plus size={17}/>Add project</button>}
      </>}
    </div>
    {error && <div className="project-error" role="alert">{error}</div>}
  </dialog>;
}
