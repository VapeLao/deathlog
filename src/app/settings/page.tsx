import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("settings");

export default function SettingsPage() {
  return renderAccountPage("security");
}
