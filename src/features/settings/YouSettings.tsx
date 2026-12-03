/** Settings card: your name, Mo's look and colour, vibration, welcome screen. */
import { periodOf } from "../../domain/greeting";
import type { AvatarColor } from "../../domain/types";
import { useMojo } from "../../state/store";
import { moColor } from "../../theme/palette";
import { Avatar, AVATAR_COLORS, AVATAR_STYLES } from "../../ui/Avatar";
import { Chip } from "../../ui/controls";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";

export function YouSettings({ showWelcomeToggle = true }: { showWelcomeToggle?: boolean }) {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const period = periodOf(new Date());
  return (
    <Fold title={t("You")} summary={s.name ? t("Hey {name}", { name: s.name }) : t("For the welcome screen when you open Mojo")}>
      <div className="col" style={{ gap: 6 }}>
        <label className="lab" htmlFor="yourName">{t("What should Mojo call you?")}</label>
        <input id="yourName" type="text" value={s.name} maxLength={30} placeholder={t("Your name")} onChange={(e) => updateSettings({ name: e.target.value })} />
      </div>
      <div className="mo-preview"><Avatar color={moColor(s)} look={s.avatarStyle} period={period} size={110} animate /></div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">{t("Mo's style")}</span>
        <div className="pick-row">
          {AVATAR_STYLES.map(([k, label]) => (
            <button key={k} className="avatar-pick" aria-pressed={s.avatarStyle === k} onClick={() => updateSettings({ avatarStyle: k })} aria-label={label}>
              <Avatar color={moColor(s)} look={k} period={period === "night" ? "afternoon" : period} size={46} />
              <span className="small">{t(label)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span className="lab">{t("Mo's colour")}</span>
        <div className="pick-row">
          {(Object.keys(AVATAR_COLORS) as AvatarColor[]).map((c) => (
            <button key={c} className="avatar-pick" aria-pressed={moColor(s) === c} onClick={() => updateSettings({ avatar: c, autoColor: "off" })} aria-label={AVATAR_COLORS[c].label}>
              <span className="swatch" style={{ background: `radial-gradient(circle at 35% 30%, ${AVATAR_COLORS[c].light}, ${AVATAR_COLORS[c].body} 50%, ${AVATAR_COLORS[c].shade})` }} />
              <span className="small">{t(AVATAR_COLORS[c].label)}</span>
            </button>
          ))}
        </div>
        <span className="small muted">{t("The whole app takes Mo's colour.")}</span>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="lab">{t("Fresh look")}</span>
        <div className="seg">
          {([["off", "Off"], ["daily", "Every day"], ["weekly", "Every week"]] as const).map(([v, l]) => (
            <button key={v} aria-pressed={(s.autoColor ?? "off") === v} onClick={() => updateSettings({ autoColor: v })}>{t(l)}</button>
          ))}
        </div>
        <span className="small muted">{t("Mo changes colour by itself, starting from yours. Picking a colour turns this off.")}</span>
      </div>
      <div className="between">
        <span style={{ fontWeight: 600 }}>{t("Vibrate on tap")}</span>
        <div className="row">
          <Chip pressed={s.haptics !== false} onClick={() => updateSettings({ haptics: true })}>{t("Yes")}</Chip>
          <Chip pressed={s.haptics === false} onClick={() => updateSettings({ haptics: false })}>{t("No")}</Chip>
        </div>
      </div>
      {showWelcomeToggle && (
        <div className="col" style={{ gap: 6 }}>
          <span className="lab">{t("Welcome screen")}</span>
          <div className="seg" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
            {([[true, "Show"], [false, "Skip, open Today"]] as const).map(([v, l]) => (
              <button key={l} aria-pressed={(s.welcome !== false) === v} onClick={() => updateSettings({ welcome: v })}>{t(l)}</button>
            ))}
          </div>
          <span className="small muted">{t("Shows every time you open Mojo, and when you come back after a minute away.")}</span>
        </div>
      )}
    </Fold>
  );
}
