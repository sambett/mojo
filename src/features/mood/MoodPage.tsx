/**
 * Mood page (bipolar profile): mood check-ins, then energy, early signs, stress vs wins,
 * and a daily anxiety level when the anxiety module is off.
 */
import { fmtDate, today } from "../../domain/dates";
import { isOn } from "../../domain/profile";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { AnxietyLevel } from "../shared/AnxietyLevel";
import { StressField } from "../shared/StressField";
import { YesNo } from "../shared/YesNo";
import { DayPicker } from "../shared/DayPicker";
import { EarlySigns } from "./EarlySigns";
import { EnergyField } from "./EnergyField";
import { MoodCard } from "./MoodCard";
import { t } from "../../i18n";

export function MoodPage() {
  const { data, date, mutateDay } = useMojo();
  const r = data.days[date] ?? {};
  const anxietyModule = isOn(data.settings, "anxiety");
  return (
    <>
      <PageHeader title="Mood" />
      <DayPicker />
      <p className="s13 muted">{date === today() ? t("Check in as often as you like. The rest, once a day is enough.") : fmtDate(date)}</p>
      <MoodCard r={r} />
      <section className="card pad col" style={{ gap: 14 }}>
        <EnergyField r={r} />
        {!anxietyModule && <AnxietyLevel r={r} />}
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <EarlySigns r={r} />
      </section>
      <section className="card pad col" style={{ gap: 12 }}>
        <StressField r={r} />
        <YesNo label="Exciting win or big new project?" value={r.win} onChange={(v) => mutateDay(date, (x) => { if (v == null) delete x.win; else x.win = v; })} />
      </section>
    </>
  );
}
