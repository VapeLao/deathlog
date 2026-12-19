import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("Custom");

export default function CustomPage() {
  return renderAccountPage("custom");
}
