import { accountPageMetadata, renderAccountPage } from "@/lib/render-account-page";

export const dynamic = "force-dynamic";
export const metadata = accountPageMetadata("links");

export default function LinksPage() {
  return renderAccountPage("socials");
}
