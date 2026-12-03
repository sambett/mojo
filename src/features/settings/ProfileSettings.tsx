/** Settings card: who Mojo is for (bipolar, anxiety or both) and which optional trackers show. */
import { PROFILES, TRACKERS, isOn, profilesOf } from "../../domain/profile";
import type { OptionalTracker, Profile } from "../../domain/profile";
import { useMojo } from "../../state/store";
import { Chip } from "../../ui/controls";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";

const PROFILE_LABEL: Record<Profile, [string, string]> = {
  bipolar: ["Bipolar", "Mood up and down, sleep, energy, early signs"],
  anxiety: ["Anxiety", "Anxiety levels, panic attacks, avoidance, worry"],
};

export function ProfileSettings() {
  const { data, updateSettings } = useMojo();
  const s = data.settings;
  const mine = profilesOf(s);
  const toggleProfile = (p: Profile) => {
    const next = mine.includes(p) ? mine.filter((x) => x !== p) : [...mine, p];
    if (next.length) updateSettings({ profiles: PROFILES.filter((x) => next.includes(x)) });
  };
  const toggleTracker = (id: OptionalTracker) => updateSettings({ trackers: { ...s.trackers, [id]: !isOn(s, id) } });

  return (
    <Fold title={t("What Mojo is for")} summary={mine.map((p) => t(PROFILE_LABEL[p][0])).join(" + ")}>
      <span className="s13 muted">{t("Pick one or both. Today, the menu and the charts follow this.")}</span>
      <div className="col" style={{ gap: 8 }}>
        {PROFILES.map((p) => (
          <Chip key={p} check pressed={mine.includes(p)} onClick={() => toggleProfile(p)}>
            <span className="col" style={{ alignItems: "flex-start" }}><strong>{t(PROFILE_LABEL[p][0])}</strong><span className="small muted">{t(PROFILE_LABEL[p][1])}</span></span>
          </Chip>
        ))}
      </div>
      <div className="col" style={{ gap: 8, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
        <span className="lab">{t("What to track")}</span>
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          {TRACKERS.filter((x) => x.optional).map((x) => (
            <Chip key={x.id} check pressed={isOn(s, x.id)} onClick={() => toggleTracker(x.id as OptionalTracker)}>{t(x.label)}</Chip>
          ))}
        </div>
        <span className="small muted">{t("Hiding something never deletes it. Past entries stay in your backups and come back if you switch it on again.")}</span>
      </div>
    </Fold>
  );
}
