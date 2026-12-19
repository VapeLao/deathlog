import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("badges");

export default function BadgesPage() {
  return renderAccountPage("badges");
}
