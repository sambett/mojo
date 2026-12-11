/** Settings and first-launch setup: a list of folding cards, one file each. */
import { isOn } from "../../domain/profile";
import { useMojo } from "../../state/store";
import { PageHeader } from "../../ui/controls";
import { FoldsOpen } from "../../ui/Fold";
import { LockSettings } from "../lock/LockSettings";
import { BackupSettings } from "./BackupSettings";
import { DaysSettings } from "./DaysSettings";
import { LanguagePicker } from "./LanguagePicker";
import { LookSettings } from "./LookSettings";
import { ProfileSettings } from "./ProfileSettings";
import { ReminderSettings } from "./ReminderSettings";
import { ScheduleSettings } from "./ScheduleSettings";
import { SignsSettings } from "./SignsSettings";
import { SnapshotSettings } from "./SnapshotSettings";
import { WaterSettings } from "./WaterSettings";
import { YouSettings } from "./YouSettings";
import { t } from "../../i18n";

/** The cards first launch also needs. */
function CoreSettings() {
  const { data } = useMojo();
  return (
    <>
      <ProfileSettings />
      <ScheduleSettings />
      {isOn(data.settings, "fluids") && <WaterSettings />}
    </>
  );
}

export function SetupPage() {
  const { updateSettings } = useMojo();
  return (
    <FoldsOpen>
      <section className="card pad col"><LanguagePicker /></section>
      <h1 style={{ marginTop: 8 }}>{t("Welcome to Mojo")}</h1>
      <p className="muted">{t("A few quick settings, then you're ready. You can change them later in Settings.")}</p>
      <YouSettings showWelcomeToggle={false} />
      <CoreSettings />
      <button className="btn primary block" style={{ minHeight: 54 }} onClick={() => { updateSettings({ setupDone: true }); window.location.hash = "today"; }}>{t("Start using Mojo")}</button>
    </FoldsOpen>
  );
}

export function SettingsPage() {
  const { data } = useMojo();
  return (
    <>
      <PageHeader title={t("Settings")} />
      <YouSettings />
      <CoreSettings />
      {isOn(data.settings, "mood") && <SignsSettings />}
      <LookSettings />
      <DaysSettings />
      <ReminderSettings />
      <BackupSettings />
      <LockSettings />
      <SnapshotSettings />
      <p className="small muted">{t("Mojo keeps everything on this phone. Nothing is sent anywhere unless you share it. Every feature is free.")}</p>
    </>
  );
}
