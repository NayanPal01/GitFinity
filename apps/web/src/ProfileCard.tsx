import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Braces, ChevronRight, FolderGit2, Globe, House, Link2, MapPin,
  Plus, Shirt, Sparkles, SquareTerminal, UserRound } from "lucide-react";
import type { Profile } from "./profile";
import { initial } from "./avatar";
import { Backdrop } from "./Backdrop";
import { Sprite } from "./Sprite";
import { SlatBackground } from "./SlatBackground";
import { Scene } from "./room/Scene";
import { readLayout, starter } from "./room/inventory";
import githubMark from "./mark-github.svg";

type CardProps = {
  data: Profile;
  customize?: () => void;
  edit?: () => void;
  openRoom: () => void;
  openProjects: () => void;
};

function ProjectPreview({ projects, open }: { projects: Profile["projects"]; open: () => void }) {
  const count = projects.length;
  return <button className="project-preview" onClick={open} aria-haspopup="dialog"
    aria-label={count ? "Featured projects (" + count + ")" : "Add featured projects"}>
    <span className="tile-title"><FolderGit2 size={18}/>Featured projects
      {!!count && <span className="project-count">{count}</span>}
      <ArrowUpRight size={18}/>
    </span>
    {count ? <span className="project-list">
      {projects.map((project, i) => <span className="project-summary" key={i}>
        <span className="project-glyph"><SquareTerminal size={20}/></span>
        <span><b>{project.title}</b><span>{project.description}</span></span>
      </span>)}
    </span> : <span className="project-empty"><Plus size={18}/>Showcase your first project</span>}
  </button>;
}

export function ProfileCard({ data, customize, edit, openRoom, openProjects }: CardProps) {
  const still = useReducedMotion();
  const [layout] = useState(() => edit ? readLayout(data.handle) : starter);
  const links = [
    { label: "GitHub", url: data.github ? "https://github.com/" + encodeURIComponent(data.github) : "",
      icon: <img src={githubMark} width={16} height={16} alt=""/> },
    { label: "Website", url: data.website, icon: <Globe size={16}/> },
    { label: "LinkedIn", url: data.linkedin, icon: <Link2 size={16}/> },
  ].filter(link => link.url.startsWith("https://"));
  const showBio = !!(data.bio || edit);
  const showSkills = !!(data.skills.length || edit);
  return <article className="identity">
    <SlatBackground/>
    <div className="showcase">
      <div className="stage" role="img" aria-label={"Pixel avatar of " + data.handle}>
        <Backdrop />
        <div aria-hidden="true" className="starlight"><i/><i/><i/><i/><i/><i/></div>
        <div className="character"><Sprite avatar={data.avatar ?? initial} /></div>
      </div>
      <div className="rank">
        <div><Sparkles size={17}/> Level 1 <span>Beginner</span><b>0 / 100 XP</b></div>
        <progress value={0} max={100} aria-label="Level progress" />
        {customize && <button onClick={customize}><Shirt size={17}/>Customize avatar<ChevronRight size={17}/></button>}
      </div>
    </div>
    <div className="details">
      <div className="profile-banner">
        <div className="profile-copy">
          <div className="handle">@{data.handle}</div>
          <h1>{data.displayName || data.handle}</h1>
          {data.profession && <p className="profession">{data.profession}</p>}
          {(data.location || data.availability) && <div className="meta">
            {data.location && <span><MapPin size={15}/>{data.location}</span>}
            {data.availability && <span className="available">{data.availability}</span>}
          </div>}
          {(!!links.length || edit) && <div className="profile-links">
            {links.length ? links.map(({ label, url, icon }) =>
              <motion.a key={label} href={url} target="_blank" rel="noopener noreferrer nofollow ugc"
                whileHover={still ? undefined : {y:-2}}>{icon}{label}<ArrowUpRight size={14}/></motion.a>) :
              <button className="prompt" onClick={edit}><Link2 size={15}/>Add profile links</button>}
          </div>}
        </div>
        <div className="visit-room">
          <div aria-hidden="true" className="miniature">
            <Scene avatar={data.avatar} layout={edit ? layout : starter} preview/>
          </div>
          <button className="visit-label" onClick={openRoom}><House size={14}/>Visit room<ArrowUpRight size={14}/></button>
        </div>
      </div>
      {(showBio || showSkills) && <div className="profile-facts">
        {showBio && <section>
          <h2 className="tile-title"><UserRound size={17}/>About</h2>
          {data.bio ? <p className="bio">{data.bio}</p> :
            <button className="prompt" onClick={edit}>Introduce yourself <ArrowUpRight size={16}/></button>}
        </section>}
        {showSkills && <section>
          <h2 className="tile-title"><Braces size={18}/>Skills</h2>
          {data.skills.length ? <div className="tags">{data.skills.map((v, i) =>
            <motion.span key={v} initial={still ? false : { scale:.92, y:4 }} animate={{ scale:1, y:0 }}
              transition={{type:"spring", stiffness:340, damping:19, delay:i*.035}}>{v}</motion.span>)}</div> :
            <button className="prompt" onClick={edit}>Add your skills <ArrowUpRight size={16}/></button>}
        </section>}
      </div>}
      {(!!data.projects?.length || edit) && <ProjectPreview projects={data.projects ?? []} open={openProjects}/>}
    </div>
  </article>;
}
