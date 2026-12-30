import { FolderOpen, Moon, Sparkles } from "lucide-react";
import type { Profile } from "../profile";
import { Scene } from "./Scene";
import "./room.css";

export function Room({ profile, owner, openProjects, openAvatar }: {
  profile: Profile; owner: boolean; openProjects: () => void; openAvatar: () => void;
}) {
  const count = profile.projects?.length ?? 0;
  return <section className="room" aria-label="Developer room">
    <div className="night">
      <div className="sky" aria-hidden="true">
        <svg width="100%" height="100%" viewBox="0 0 700 370" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
          {Array.from({ length: 135 }, (_, i) => <rect key={i} width={i%9 ? 1 : 2} height={i%9 ? 1 : 2}
            x={(i * 193 + i * i * 19) % 701} y={(i * 139 + i * i * 13) % 269}
            opacity={.4 + (i%5)/8} fill={i%3 ? "#fff3df" : "#f9c3ff"}/>)}
        </svg>
      </div>
      <div className="hills" aria-hidden="true"/>
      <div className="room-title">
        <span><Moon size={15}/>Twilight</span>
        <span><Sparkles size={15}/>Level 1</span>
      </div>
      <Scene avatar={profile.avatar} onProjects={openProjects} onAvatar={openAvatar}
        avatarLabel={owner ? "Customize your character" : "View developer profile"} />
    </div>
    <div className="room-info">
      <div>
        <h1>{owner ? "My room" : "@" + profile.handle + "’s room"}</h1>
        <p>Open the laptop to explore projects. Tap the lamp to change the light.</p>
      </div>
      <button onClick={openProjects} className="primary"><FolderOpen size={17}/>Projects <b>{count}</b></button>
    </div>
  </section>;
}
