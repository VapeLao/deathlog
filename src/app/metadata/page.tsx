import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("metadata");

export default function MetadataPage() {
  return renderAccountPage("metadata");
}
