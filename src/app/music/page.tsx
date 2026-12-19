import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("music");

export default function MusicPage() {
  return renderAccountPage("music");
}
