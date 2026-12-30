import type { ReactNode } from "react";
import { Moon, Sparkles } from "lucide-react";

export function Twilight({ children }: { children: ReactNode }) {
  return <div className="night">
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
    {children}
  </div>;
}
