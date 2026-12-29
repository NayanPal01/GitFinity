import { useEffect, useRef } from "react";

// Static, low-resolution mountain lake. The same scene is drawn once per mount.
function paint(ctx: CanvasRenderingContext2D) {
  let seed = 91;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function box(color: string, x: number, y: number, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 168);
  ["#141739", "#46358e", "#9561df", "#ff9f98", "#714cba", "#231b49"].forEach((c,i) => sky.addColorStop(i / 5, c));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 180, 168);
  for (let i = 0; i < 105; i++) {
    const x = random() * 180, y = random() * 72;
    box("#fffbe6", x, y);
    if (i % 12 === 0) {
      box("#ffdfef99", x-1, y, 3);
      box("#ffdfef99", x, y-1, 1, 3);
    }
  }
  for (let y = -10; y <= 10; y++) {
    const r = Math.round(Math.sqrt(104 - y*y));
    box("#fff1ce", 138-r, 34+y, 2*r);
  }
  for (let i = 0; i < 23; i++) {
    const start = random()*180, y = random()*44+41;
    for (let j = 0; j < 5; j++) box("#ffc7d340", start+j*3, y+random()*3, random()*20, 2);
  }
  function pine(x: number, y: number, size: number, color: string) {
    box(color, x, y-size, 1, size);
    for (let j = 0; j < size-2; j++) {
      const w = Math.floor(j * .17 + (j%5)*.48);
      box(color, x-w, y-size+j, 2*w+1);
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    const color = ["#9660b1", "#624994", "#3c327a"][layer];
    for (let x = 0; x < 180; x++) {
      const y = 90 + layer*9 - Math.abs(90-x)*.29 + 5*Math.sin(x*.09+layer*3) + 3*Math.sin(x*.21)+random()*2;
      box(color, x, y, 1, 111-y);
      if (layer === 2 && x%3 === 0) pine(x, y+1, 3+random()*9, color);
    }
  }
  for (let i = 0; i < 220; i++) box("#ffc0fa55", random()*180, 111+random()*28, random()*9);
  for (const side of [0, 180]) {
    const dir = side ? -1 : 1;
    for (let i = 0; i < 48; i+=3) pine(side+dir*i, 132, (50-i)*(.6+random()*.7), "#292355");
    for (let i = 0; i < 40; i+=6) pine(side+dir*i, 150, (51-i)*(1+random()), "#161636");
  }
  for (let x=0; x<180; x++) {
    const y = 139 - Math.abs(x-90)*.12 + random()*3;
    box("#15132d", x, y, 1, 40);
    box("#393067", x, y-1, 1, 2);
    if (x < 60 || x > 120) {
      box("#514193", x, y-random()*6, 1, 4);
      if (random() < .22) box("#ffade7", x, y-random()*8, 2, 2);
    }
  }
  for (let i = 0; i < 160; i++) box("#292044", random()*180, 143+random()*25, random()*6, 2);
  for (let y=-8; y<=8; y++) {
    const w = Math.round(Math.sqrt(74-y*y)*4.7);
    box("#382960", 90-w, 139+y, w*2, 6);
    box("#ad87ff", 90-w, 139+y, w*2, 2);
    box("#6956a4", 92-w, 139+y, Math.max(0, w*2-4));
    box("#34294f", 90-w*.52, 139+y*.45, w*1.04);
  }
}

export function Backdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (context) paint(context);
  }, []);
  return <canvas aria-hidden="true" ref={canvas} width="180" height="168" />;
}
