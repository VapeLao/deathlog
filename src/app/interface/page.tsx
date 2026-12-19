import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("interface");

export default function InterfacePage() {
  return renderAccountPage("interface");
}
