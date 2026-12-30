import { useRef, useState } from "react";
import { ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useReducedMotion } from "motion/react";
import FlexCarousel, { type CarouselHandle } from "./bits/FlexCarousel";
import { spritePaths } from "./Sprite";
import { type Avatar, palettes, styles } from "./avatar";

// The carousel needs image textures. Only the local pixel paths and fixed
// palette values go into the SVG, never a profile field or a remote URL.
function look(title: string, avatar: Avatar, sky: string, horizon: string) {
  const figure = spritePaths(avatar).map(({ fill, d }) => `<path fill="${fill}" d="${d}"/>`).join("");
  const stars = Array.from({ length: 44 }, (_, i) =>
    `M${(i * 31 + avatar.hair) % 80} ${(i * i * 7 + avatar.skin) % 53}h1v1h-1Z`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="576" viewBox="0 0 80 96" shape-rendering="crispEdges">
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#17132f"/><stop offset=".46" stop-color="${sky}"/>
      <stop offset=".72" stop-color="${horizon}"/><stop offset="1" stop-color="#19132a"/>
    </linearGradient>
    <path fill="url(#sky)" d="M0 0h80v96H0z"/>
    <path fill="#fffeec" opacity=".75" d="${stars} M12 23h5v1h-5zM14 21h1v5h-1z"/>
    <circle cx="63" cy="18" r="7" fill="#fff1cf"/>
    <path fill="#fff" opacity=".26" d="M51 21h16v1H51zM58 23h19v1H58zM0 39h21v1H0zM5 38h10v1H5z"/>
    <path fill="#181430" opacity=".5" d="M0 48h7v6h5v-3h7v8h6v6h32v-9h6v-7h7v9h6V47h4v49H0z"/>
    <path fill="#181430" d="M0 61h9v5h6v-6h5v10h38v-6h8v4h6V56h8v40H0z"/>
    <path fill="${horizon}" d="M2 64h4v1H2zM17 63h1v3h-1zM74 59h4v1h-4zM74 62h4v1h-4z"/>
    <ellipse cx="40" cy="81" rx="29" ry="8" fill="${sky}"/>
    <ellipse cx="40" cy="79" rx="29" ry="8" fill="${horizon}"/>
    <ellipse cx="40" cy="79" rx="27" ry="7" fill="#282140"/>
    <g transform="translate(19 14) scale(1.75)">${figure}</g>
  </svg>`;
  const alt = `${styles[avatar.style]} hair, ${Object.keys(palettes.hoodie)[avatar.hoodie]} hoodie`;
  return { title, avatar, alt, src: "data:image/svg+xml," + encodeURIComponent(svg) };
}

const looks = [
  look("Twilight", { style: 0, skin: 1, hair: 3, hoodie: 0 }, "#7750cf", "#ffb6ec"),
  look("Aurora", { style: 2, skin: 4, hair: 4, hoodie: 2 }, "#197386", "#89ffcb"),
  look("Sundown", { style: 3, skin: 2, hair: 1, hoodie: 4 }, "#b44667", "#ffbc69"),
  look("Frost", { style: 1, skin: 0, hair: 5, hoodie: 5 }, "#3e68bb", "#99ebff"),
  look("Ember", { style: 0, skin: 5, hair: 2, hoodie: 4 }, "#b45436", "#ffc78b"),
  look("Midnight", { style: 3, skin: 3, hair: 0, hoodie: 1 }, "#473eaf", "#9fafff"),
  look("Blossom", { style: 1, skin: 1, hair: 4, hoodie: 3 }, "#a3428e", "#ffadb0"),
];

export default function StarterLooks({ onTry }: { onTry: (avatar: Avatar) => void }) {
  const carousel = useRef<CarouselHandle>(null);
  const reduced = useReducedMotion();
  const [unavailable, setUnavailable] = useState(false);
  const [active, setActive] = useState(0);
  const current = looks[active];
  function step(delta: -1 | 1) {
    if (carousel.current) carousel.current.step(delta);
    else setActive(i => (i + delta + looks.length) % looks.length);
  }

  return <section className="starter-looks" aria-label="Starter looks">
    <div className="look-gallery">
      {reduced || unavailable
        ? <img src={current.src} alt={current.alt}/>
        : <FlexCarousel ref={carousel} items={looks} label="Starter avatars"
            preset="liquid" intro="rise" cardHeight={0.82} gap={16} radius={18} bend={0.2}
            focusOnClick={false} captions={false} captureWheel={false}
            onUnavailable={() => setUnavailable(true)} onChange={setActive}
            onSelect={index => onTry(looks[index].avatar)}/>}
    </div>
    <div className="look-switcher">
      <button aria-label="Previous look" onClick={() => step(-1)}><ChevronLeft size={18}/></button>
      <button className="try-look" onClick={() => onTry(current.avatar)}>
        Try {current.title} <ArrowDown size={15}/>
      </button>
      <button aria-label="Next look" onClick={() => step(1)}><ChevronRight size={18}/></button>
    </div>
    {(reduced || unavailable) && <span className="flex-carousel__live" aria-live="polite">{current.title}, {current.alt}</span>}
  </section>;
}
