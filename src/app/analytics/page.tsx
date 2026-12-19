import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("analytics");

export default function AnalyticsPage() {
  return renderAccountPage("overview");
}
