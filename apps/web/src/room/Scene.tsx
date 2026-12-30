import { useId, useState } from "react";
import { Sprite } from "../Sprite";
import { initial, type Avatar } from "../avatar";
import { starter, type Layout } from "./inventory";
import desk from "./assets/desk_basic.png";
import laptop from "./assets/laptop_silver.png";
import windowPane from "./assets/Window.png";
import door from "./assets/Closed-door.png";
import oak from "./assets/floor_wood_oak_01.png";
import lamp from "./assets/brass-floor-lamp.png";

// All scene layers share a 360 × 284 artboard. Hit areas are large enough for touch
// and follow the same anchors as the sprites when the viewport changes.
type SceneProps = { avatar: Avatar | null; layout?: Layout } & (
  | { preview: true }
  | { preview?: false; onProjects: () => void; onAvatar: () => void; avatarLabel: string; laptopLabel?: string }
);

export function Scene(props: SceneProps) {
  const { avatar, layout = starter } = props;
  const [lit, setLit] = useState(true);
  const id = useId();
  const fill = (name: string) => "url(#" + id + name + ")";
  return <div className={"diorama" + (layout.lamp && lit ? " light-on" : "")}>
    <svg viewBox="0 0 360 284" aria-hidden="true" className="architecture">
      <defs>
        <pattern id={id+"wood"} width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .5 -1 .5 0 0)">
          <image href={oak} width="32" height="32" />
        </pattern>
        <linearGradient id={id+"left"} x2="0" y2="1">
          <stop stopColor="#655494"/><stop offset="1" stopColor="#443570"/>
        </linearGradient>
        <linearGradient id={id+"right"} x2="0" y2="1">
          <stop stopColor="#9a79c2"/><stop offset="1" stopColor="#645087"/>
        </linearGradient>
        <linearGradient id={id+"shade"} x2="0" y2="1">
          <stop stopColor="#251439" stopOpacity=".78"/><stop offset=".65" stopColor="#60244f" stopOpacity=".23"/>
          <stop offset="1" stopColor="#32204a" stopOpacity=".32"/>
        </linearGradient>
        <linearGradient id={id+"beam"} x2="1" y2=".5">
          <stop stopColor="#ffe1b5" stopOpacity=".48"/><stop offset="1" stopColor="#ffdfeb" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id={id+"warm"}>
          <stop stopColor="#fff7af" stopOpacity=".95"/><stop offset=".34" stopColor="#ffac53" stopOpacity=".57"/>
          <stop offset="1" stopColor="#ff9747" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id={id+"bounce"}>
          <stop stopColor="#ffac68" stopOpacity=".58"/><stop offset="1" stopColor="#ff9a59" stopOpacity="0"/>
        </radialGradient>
        <clipPath id={id+"floor"}><path d="M20 188 180 108 340 188 180 268Z"/></clipPath>
      </defs>
      <g strokeLinejoin="round" stroke="#211938" strokeWidth="2">
        <path fill="#593757" d="M15 186 180 267 180 279 15 197Z"/>
        <path fill="#8a5065" d="M345 186 180 267 180 279 345 197Z"/>
        <path fill="#3c2b60" d="M15 89 20 92 20 188 15 191Z"/>
        <path fill="#544078" d="M345 89 340 92 340 188 345 191Z"/>
        <path fill="#c2a1ef" d="M15 89 180 6 345 89 340 93 180 13 20 93Z"/>
        <path fill={fill("left")} d="M20 92 180 12V108L20 188Z"/>
        <path fill={fill("right")} d="M340 92 180 12V108L340 188Z"/>
      </g>
      <g clipPath={fill("floor")}>
        <rect x="18" y="106" width="324" height="164" fill="#b37651"/>
        <rect x="18" y="106" width="324" height="164" fill={fill("wood")}/>
        <rect x="18" y="106" width="324" height="164" fill={fill("shade")}/>
        <path d="M82 157 107 144 241 211 216 224Z M113 142 137 130 271 197 247 209Z" fill={fill("beam")}/>
        <path d="M17 188 180 108 343 188" stroke="#2e184c" strokeOpacity=".36" strokeWidth="12" fill="none"/>
      </g>
      <path d="M20 188 180 268 340 188" fill="none" stroke="#ffbc8f" strokeWidth="2"/>
      <path d="M20 183 180 103 340 183" fill="none" stroke="#382653" strokeWidth="8"/>
      <path d="M20 179 180 99 340 179" fill="none" stroke="#b28ab7" strokeWidth="2"/>
      <path d="M20 98 180 18 340 98" fill="none" stroke="#372658" opacity=".45" strokeWidth="4"/>
      <g opacity=".28" fill="#d3aeff">
        {Array.from({length:9}, (_, i) => <path key={i} d={`M${27+i*16} ${105-i*8}l8 -4v2l-8 4z`}/>)}
      </g>
      <g transform="translate(88 44)">
        <image href={windowPane} width="46" height="92"/>
        <path d="M0 92 44 70 49 73 5 95Z" fill="#cba8f4"/>
        <path d="M5 95 49 73v4L5 99Z" fill="#453862"/>
      </g>
      <image href={door} width="52" height="104" transform="translate(247 31) scale(-1 1)"/>
      {layout.sign && <g transform="translate(49 116) skewY(-26.565)">
        <rect x="-2" y="-2" width="26" height="27" fill="#2c1c46"/>
        <rect width="22" height="22" fill="#443069"/>
        <path d="m7 8-4 4 4 4m8-8 4 4-4 4m-3-10-2 12" stroke="#eab9ff" strokeWidth="2" fill="none"/>
      </g>}
      {layout.garland && <g>
        <path d="M245 53Q291 98 337 98" fill="none" stroke="#45284e" strokeWidth="1.5"/>
        {[0.08,.26,.44,.62,.8,.96].map(t => <g key={t} transform={`translate(${245+92*t} ${53+90*t-45*t*t})`}>
          <circle r="8" fill={fill("warm")} opacity=".65"/>
          <rect x="-1.5" y="1" width="3" height="4" fill="#ffecae"/>
        </g>)}
      </g>}
      {layout.lamp && <g className="warmth">
        <ellipse cx="282" cy="120" rx="54" ry="46" fill={fill("warm")}/>
        <ellipse cx="266" cy="178" rx="68" ry="31" fill={fill("bounce")} clipPath={fill("floor")}/>
      </g>}
      <g fill="#261736" opacity=".54">
        {layout.lamp && <ellipse cx="281" cy="189" rx="18" ry="6"/>}
        <ellipse cx="203" cy="212" rx="26" ry="8"/>
        <path d="M68 175 140 139 187 162 114 198Z"/>
      </g>
      {layout.lamp && <>
        <image className="floor-light" href={lamp} x="261" y="93" width="40" height="101.65"/>
        <circle className="warmth" cx="281" cy="113" r="26" fill={fill("warm")}/>
      </>}
      <image href={desk} x="75" y="35" width="96" height="192"/>
      <path d="M101 133 121 123 144 134 124 144Z" fill="#291832" opacity=".55"/>
      <image href={laptop} width="44" height="88" transform="translate(144 72) scale(-1 1)"/>
    </svg>
    {props.preview ? <div className="room-sprite person"><Sprite avatar={avatar ?? initial}/></div> : <>
      <button className="room-sprite person" onClick={props.onAvatar} aria-label={props.avatarLabel} title={props.avatarLabel}>
        <Sprite avatar={avatar ?? initial}/>
      </button>
      {layout.lamp && <button className="room-sprite light" onClick={() => setLit(!lit)} aria-label="Floor lamp"
        aria-pressed={lit} title={lit ? "Turn lamp off" : "Turn lamp on"}/>}
      <button className="room-sprite computer" onClick={props.onProjects} aria-label={props.laptopLabel ?? "Open laptop projects"} title={props.laptopLabel ?? "Open projects"}>
        <span aria-hidden="true"/>
      </button>
    </>}
  </div>;
}
