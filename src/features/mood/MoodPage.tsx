/**
 * Mood page (bipolar profile). Everything here is once a day, best in the evening:
 * the life chart (down / up by how much it got in the way), irritability, activation, unusual experiences,
 * early signs, stress vs wins, daily rhythm, and as-needed doses when the anxiety page is off.
 * Energy and anxiety are on Today › Evening.
 */
import { fmtDate, today } from "../../domain/dates";
import { isOn } from "../../domain/profile";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { DayPicker } from "../shared/DayPicker";
import { PrnCard } from "../shared/PrnCard";
import { StressField } from "../shared/StressField";
import { YesNo } from "../shared/YesNo";
import { BipolarDaily } from "./BipolarDaily";
import { EarlySigns } from "./EarlySigns";
import { LifeChartCard } from "./LifeChartCard";
import { RhythmField } from "./RhythmField";
import { t } from "../../i18n";

export function MoodPage() {
  const { data, date, mutateDay } = useMojo();
  const s = data.settings;
  const r = data.days[date] ?? {};
  return (
    <>
      <PageHeader title={t("Mood")} />
      <DayPicker />
      <p className="s13 muted">{date === today() ? t("Once a day is enough, best in the evening. Energy and anxiety are on Today › Evening.") : fmtDate(date)}</p>
      <LifeChartCard r={r} />
      <BipolarDaily r={r} />
      <section className="card pad col" style={{ gap: 12 }}>
        <EarlySigns r={r} />
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <StressField r={r} />
        <YesNo label="Exciting win or big new project?" value={r.win} onChange={(v) => mutateDay(date, (x) => { if (v == null) delete x.win; else x.win = v; })} />
      </section>
      {isOn(s, "rhythm") && <RhythmField r={r} />}
      {isOn(s, "prn") && !isOn(s, "anxiety") && <PrnCard r={r} />}
    </>
  );
}
