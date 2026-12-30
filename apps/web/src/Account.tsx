import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { GitHubButton, SessionLoader, Welcome } from "./Welcome";

type User = { login: string; handle: string | null };
const callbackMessages: Record<string, string> = {
  cancelled: "GitHub sign-in was cancelled.",
  expired: "Your sign-in link expired. Please try again.",
  failed: "We couldn't complete GitHub sign-in. Please try again.",
};

async function post(path: string, body = {}) {
  return fetch("/api/v1/auth/" + path, {
    method: "POST", headers: { "Content-Type": "application/json", "X-GitFinity": "1" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
  });
}

export function Brand() {
  return <a className="brand" href="/" aria-label="GitFinity home"><strong>
    <svg aria-hidden="true" viewBox="0 0 36 20" fill="none" stroke="currentColor" strokeWidth="4">
      <path d="M15 7 10 2H5L2 5V15L5 18H10L26 2H31L34 5V15L31 18H26L21 13"/>
    </svg>GitFinity</strong></a>;
}

export function Account({ children }: { children: (user: User | null) => ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState("loading");
  const [message, setMessage] = useState("");
  const [handle, setHandle] = useState("");
  const guestStudio = location.pathname === "/studio";

  useEffect(() => {
    if (!user) document.title = guestStudio ? "Avatar studio · GitFinity" : "GitFinity · Your developer profile";
    else if (!user.handle) document.title = "Choose a username · GitFinity";
  }, [guestStudio, user]);

  useEffect(() => {
    const controller = new AbortController();
    const reason = new URLSearchParams(location.search).get("auth");
    if (reason) {
      setMessage(Object.hasOwn(callbackMessages, reason) ? callbackMessages[reason] : callbackMessages.failed);
      history.replaceState(null, "", location.pathname);
    }
    async function restore() {
      try {
        const res = await fetch("/api/v1/auth/session", {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        setUser(data.user);
      } catch {
        if (!controller.signal.aborted) setMessage("Sign-in is unavailable. You can still customize your avatar.");
      } finally { if (!controller.signal.aborted) setBusy(""); }
    }
    void restore();
    return () => controller.abort();
  }, []);

  async function authenticate() {
    setMessage("");
    setBusy("login");
    try {
      const res = await post("github");
      if (!res.ok) throw new Error();
      const url = new URL((await res.json()).url);
      if (url.origin !== "https://github.com" || url.pathname !== "/login/oauth/authorize") throw new Error();
      location.assign(url);
    } catch {
      setMessage("Couldn't start GitHub sign-in. Please try again.");
      setBusy("");
    }
  }

  async function logout() {
    setBusy("logout");
    setMessage("");
    try {
      const res = await post("logout");
      if (res.status !== 204) throw new Error();
      setUser(null);
      setHandle("");
      setMessage("Signed out.");
    } catch { setMessage("Couldn't sign out. Please retry."); }
    finally { setBusy(""); }
  }

  async function claim(event: FormEvent) {
    event.preventDefault();
    if (!user || busy) return;
    setBusy("claim");
    setMessage("");
    try {
      const res = await post("handle", { handle });
      const data = await res.json();
      if (res.status === 401) {
        setUser(null);
        setMessage("Session expired. Sign in again.");
      } else if (res.status === 409) {
        setMessage(data.error === "taken" ? "That username is taken. Try another." : "Username already set. Refresh this page.");
      } else if (res.status === 201) {
        setUser({ ...user, handle: data.handle });
        setMessage("Username saved. Your profile is private.");
      } else throw new Error();
    } catch { setMessage("Couldn't save your username. Please try again."); }
    finally { setBusy(""); }
  }

  if (busy === "loading") return <SessionLoader />;
  const notice = message && <div className="notice" role="alert">{message}
    <button aria-label="Dismiss message" onClick={() => setMessage("")}>×</button>
  </div>;
  const account = user ? <div className="account">
    <span title={user.handle ?? user.login}>@{user.handle ?? user.login}</span>
    <button disabled={!!busy} onClick={logout} aria-label="Sign out" title="Sign out">
      <LogOut size={16}/><span>Sign out</span>
    </button>
  </div> : null;
  const login = <GitHubButton landing={!guestStudio} busy={busy === "login"} signIn={authenticate}/>;

  if ((!user && !guestStudio) || user?.handle === null) {
    return <Welcome brand={<Brand/>} account={account} notice={notice}>
      {user ? <form className="claim" onSubmit={claim}>
        <label htmlFor="handle">Choose your GitFinity username</label>
        <p id="handle-help">Use 3–32 letters, numbers, underscores or hyphens. Start with a letter or number. Your profile starts private.</p>
        <div>
          <input id="handle" aria-describedby="handle-help" autoComplete="username" autoCapitalize="none"
            placeholder="Username" required pattern="[a-zA-Z0-9][a-zA-Z0-9_\-]{2,31}" maxLength={32}
            value={handle} onChange={e => setHandle(e.target.value.toLowerCase())}/>
          <button disabled={!!busy}>{busy === "claim" ? "Saving…" : "Claim username"}</button>
        </div>
      </form> : login}
    </Welcome>;
  }
  return <>
    <header><Brand />{account ?? login}</header>
    {notice}
    {children(user)}
  </>;
}
