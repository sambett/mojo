import { useEffect, useState } from "react";
import { fmtDate, today } from "../../domain/dates";
import { KEEP_DAYS, listSnapshots, readSnapshot } from "../../platform/snapshots";
import type { SnapshotInfo } from "../../platform/snapshots";
import { useMojo } from "../../state/store";
import { Fold } from "../../ui/Fold";
import { t } from "../../i18n";

/** The automatic daily copies kept on this phone, with a way to put one back. */
export function SnapshotSettings() {
  const { openSheet, replaceAll } = useMojo();
  const [list, setList] = useState<SnapshotInfo[] | null>(null);
  useEffect(() => { listSnapshots().then(setList); }, []);
  const restore = (sn: SnapshotInfo) => openSheet({
    type: "confirm", title: t("Go back to {date}?", { date: fmtDate(sn.day, { day: "numeric", month: "long" }) }), confirmLabel: t("Restore this copy"),
    text: t("Mojo is replaced with the copy from that day: {d} days, {p} prescriptions, {w} weights. Anything added since then is lost, so save a CSV backup first if unsure.", { d: sn.days, p: sn.prescriptions, w: sn.weights }),
    onConfirm: async () => {
      const d = await readSnapshot(sn.day);
      if (!d) return openSheet({ type: "msg", title: t("Not restored"), text: t("That copy couldn't be read.") });
      replaceAll(d);
      openSheet({ type: "msg", title: t("Restored"), text: t("Mojo is back to {date}.", { date: fmtDate(sn.day, { day: "numeric", month: "long" }) }) });
    },
  });
  return (
    <Fold title={t("Automatic copies")} summary={t("Last {n} days kept on this phone", { n: KEEP_DAYS })}>
      <span className="s13 muted">{t("Mojo saves a copy of everything on this phone each day and keeps the last {n} days. Useful after a wrong edit. If the phone is lost they're lost too, so keep the Drive backup.", { n: KEEP_DAYS })}</span>
      {list == null ? <span className="small muted">{t("Loading…")}</span> : list.length === 0 ? <span className="small muted">{t("No copies yet: the first one is made as you use Mojo.")}</span> : (
        <div className="list">
          {list.map((sn) => (
            <button key={sn.day} className="hist" onClick={() => restore(sn)}>
              <span style={{ fontWeight: 600 }}>{sn.day === today() ? t("Today") : fmtDate(sn.day, { weekday: "short", day: "numeric", month: "short" })}</span>
              <span className="small muted" style={{ gridColumn: "1 / span 2" }}>{t("{d} days · {p} prescriptions · {w} weights · tap to restore", { d: sn.days, p: sn.prescriptions, w: sn.weights })}</span>
            </button>
          ))}
        </div>
      )}
    </Fold>
  );
}
