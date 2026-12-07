import type { Metadata } from "next";
import { PageBody, PageIntro } from "@/components/ui/page";
import { InstallGuide } from "@/components/pwa/install-guide";

export const metadata: Metadata = { title: "Install BaraAction" };
export default function InstallPage() {
  return <><PageIntro eyebrow="BaraAction on your phone" title="Add BaraAction to your phone" description="Get quick access to the same complaint service from your home screen." /><PageBody className="!py-8 sm:!py-10"><InstallGuide /></PageBody></>;
}
