import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("widgets");

export default async function WidgetsPage() {
  return renderAccountPage("widgets");
}
