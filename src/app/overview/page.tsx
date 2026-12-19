import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("overview");

export default function OverviewPage() {
  return renderAccountPage("home");
}
