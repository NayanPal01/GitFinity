import { useState } from "react";
import { FolderOpen, Pencil, Monitor } from "lucide-react";
import type { Profile } from "../profile";
import { Scene } from "./Scene";
import { Twilight } from "./Twilight";
import { RoomEditor } from "./RoomEditor";
import { readLayout, sameLayout, starter, type Layout } from "./inventory";
import "./room.css";

export function Room({ profile, owner, openProjects, openAvatar }: {
  profile: Profile; owner: boolean; openProjects: () => void; openAvatar: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(() => owner ? readLayout(profile.handle) : starter);
  const [notice, setNotice] = useState("");
  const layout = owner ? local : starter;
  function close(result?: Layout) {
    setEditing(false);
    if (result) {
      setLocal(result);
      setNotice("Room saved in this browser.");
    }
  }
  return <section className="room" aria-label="Developer room">
    <Twilight>
      <Scene key={String(owner) + String(layout.lamp)} avatar={profile.avatar} layout={layout} onProjects={openProjects} onAvatar={openAvatar}
        avatarLabel={owner ? "Customize your character" : "View developer profile"} />
    </Twilight>
    <div className="room-info">
      <div>
        <h1>{owner ? "My room" : "@" + profile.handle + "’s room"}</h1>
        <p>Open the laptop to explore projects.{layout.lamp && " Tap the lamp to change the light."}</p>
        {owner && <div role="status" className="local-room-note">
          {(notice || !sameLayout(layout, starter)) && <><Monitor size={14}/>{notice || "Custom layout on this browser only"}</>}
        </div>}
      </div>
      <div className="room-actions">
        {owner && <button onClick={() => { setNotice(""); setEditing(true); }}><Pencil size={16}/>Edit room</button>}
        <button onClick={openProjects} className="primary"><FolderOpen size={17}/>Projects <b>{profile.projects?.length ?? 0}</b></button>
      </div>
    </div>
    {owner && editing && <RoomEditor profile={profile} current={local} close={close}/>}
  </section>;
}
