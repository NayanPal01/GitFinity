import { useEffect, useRef } from "react";

// Paint at roughly three CSS pixels per cell. A fixed seed keeps the view stable on resize.
function paint(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const scale = canvas.clientWidth < 760 ? 2 : 3;
  const w = Math.ceil(canvas.clientWidth / scale);
  const h = Math.ceil(canvas.clientHeight / scale);
  if (!w || !h || (canvas.width === w && canvas.height === h)) return;
  canvas.width = w;
  canvas.height = h;
  let seed = 77;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function rect(color: string, x: number, y: number, width = 1, height = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), Math.ceil(height));
  }

  for (let i = 0; i < w * h / 300; i++) {
    const x = random() * w, y = random() * h * .88;
    if ((x < w*.46 && y < h*.74) || y < h*.095) continue;
    const color = ["#c5bcff40", "#928de965", "#e3cdffa0", "#ffede9"][i % 4];
    rect(color, x, y);
    if (i % 31 === 0) {
      rect("#dfc6ff88", x-1, y, 3);
      rect("#dfc6ff88", x, y-1, 1, 3);
      rect("#fff2df", x, y);
    }
  }
  const horizon = Math.floor(h * .92);
  const shore = w * .59;
  const depth = Math.min(h * .18, w * .19);
  for (let i = 0; i < 30; i++) {
    const x = random() * w, y = horizon - depth * (.42 + random() * .67);
    for (let j = 0; j < 4; j++) {
      rect("#ffc5de13", x + random()*20, y-j, random()*33+2);
    }
  }
  function pine(x: number, y: number, size: number, color: string) {
    const top = Math.floor(y-size);
    rect(color, x, top, 1, size);
    for (let j = 3; j < size * .92; j++) {
      const width = Math.floor(j * .19 * (1 - .44 * (j%6)/6) + random() * 1.5);
      rect(color, x-width, top+j, width*2+1);
    }
  }
  // Jagged ridges, a scattering of lit windows, and a narrow inlet.
  const ridges = ["#674994", "#423174", "#271f53", "#171535"];
  ridges.forEach((color, layer) => {
    let noise = 0;
    for (let x = 0; x < w; x++) {
      noise = .92 * noise + random()*1.7 - .85;
      const d = Math.abs(x - shore) / w;
      const ridge = .2 * Math.sin(x*.05+layer*5) + .08 * Math.sin(x*.107+layer) + .05*Math.cos(x*.28);
      const y = Math.min(horizon, horizon - Math.floor(depth * (.52 - layer*.135 + d*(.98+ridge*2)) + noise));
      rect(color, x, y, 1, horizon-y);
      if (layer === 2 && random() < .13) {
        const size = Math.floor(random()*5) + 2;
        rect(color, x, y-size, 4, size+3);
        rect("#ffcc98", x+1, y-size+1);
        if (size > 4) rect("#f49a9e", x+1, y-size+3, 2);
      }
      if (layer === 3 && x%2 === 0) pine(x, y, random()*depth*.18+2, color);
    }
  });
  for (let y = horizon; y < h; y++) {
    const ripple = Math.abs(Math.sin(y*37));
    rect("#1a163d", 0, y, w);
    rect("#493575", shore-w*.21, y, w*.42);
    rect("#835499", shore-w*.07-ripple*6, y, w*.14+ripple*12);
    for (let j=0; j<18; j++) {
      const x = (random()-.5)*w*.45;
      rect(Math.abs(x) < w*.045 ? "#ffc092" : "#291c53", shore+x, y, random()*10+1);
    }
  }
  for (let x=0; x<w; x++) {
    const distance = Math.abs(x-shore) / w;
    const y = Math.floor(h + 3 - (distance-.12)*depth*1.86 + Math.sin(x*.12)*1.6);
    rect("#0c0c21", x, y, 1, Math.max(0,h-y));
    if (x%3 === 0 && distance > .2) pine(x, y, (random()+.19)*depth*(distance-.17)*1.58, "#0c0c21");
  }
}

export function Skyline() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => paint(canvas));
    observer.observe(canvas);
    paint(canvas);
    return () => observer.disconnect();
  }, []);
  return <div className="skyline" aria-hidden="true"><canvas ref={ref}/><i/><i/><i/></div>;
}
