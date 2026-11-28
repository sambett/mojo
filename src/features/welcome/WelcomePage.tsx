/** The first thing you see when you open Mojo: Mo, a greeting for the time of day, one line about today. */
import { useState } from "react";
import { fmtDate, today } from "../../domain/dates";
import { greeting, periodOf, todayLine } from "../../domain/greeting";
import { useMojo } from "../../state/store";
import { Avatar } from "../../ui/Avatar";

export function WelcomePage({ onDone }: { onDone: () => void }) {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const now = new Date();
  const period = periodOf(now);
  const [askName, setAskName] = useState(false);
  const [name, setName] = useState("");
  const [wiggle, setWiggle] = useState(0);

  const saveName = () => { if (name.trim()) updateSettings({ name: name.trim().slice(0, 30) }); setAskName(false); };

  return (
    <main className="welcome" aria-label="Welcome">
      <span className="welcome-brand">Mojo</span>
      <div className="welcome-mid">
        <button key={wiggle} className="welcome-avatar" onClick={() => setWiggle((w) => w + 1)} aria-label="Mo, your Mojo companion">
          <Avatar color={s.avatar} look={s.avatarStyle} period={period} size={156} animate />
        </button>
        <h1 className="welcome-hi">{greeting(now, s.name)}</h1>
        <p className="muted" style={{ margin: 0 }}>{fmtDate(today(now))}</p>
        <p className="welcome-line">{todayLine(data.days[today(now)], !!data.sleepingRow, now, s.glassMl)}</p>
        {!s.name && !askName && <button className="linkbtn" onClick={() => setAskName(true)}>What should Mojo call you?</button>}
        {askName && (
          <form className="row" style={{ gap: 8, width: "100%", maxWidth: 320 }} onSubmit={(e) => { e.preventDefault(); saveName(); }}>
            <input type="text" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={30} />
            <button className="btn primary" type="submit">Save</button>
          </form>
        )}
      </div>
      <button className="btn primary block welcome-go" onClick={onDone}>Open today</button>
    </main>
  );
}
