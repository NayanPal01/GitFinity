import { createRoot } from "react-dom/client";
import { Account, Brand } from "./Account";
import { ProfilePage } from "./ProfilePage";
import { Studio } from "./Studio";
import "@fontsource-variable/geist";
import "./style.css";
import "./profile.css";
import "./welcome.css";
import "./workspace.css";
import "./profile-card.css";

function App() {
  const route = location.pathname.match(/^\/u\/([^/]+)\/?$/);
  if (route) return <>
    <header><Brand /><a className="home-link" href="/">Open GitFinity</a></header>
    <ProfilePage visitor={route[1]} />
  </>;
  return <Account>{user => user?.handle
    ? <ProfilePage key={user.handle} owner={user.handle} />
    : <Studio />}</Account>;
}

createRoot(document.getElementById("root")!).render(<App />);
