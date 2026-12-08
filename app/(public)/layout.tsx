import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { RouteFocus } from "@/components/ui/route-focus";
import { StorageNotice } from "@/components/ui/storage-notice";
import { isDatabaseConfigured } from "@/lib/db";
import { LocalizedText } from "@/components/i18n/language-provider";


export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <a href="#main-content" className="skip-link">
        <LocalizedText>Skip to main content
      </LocalizedText></a>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <RouteFocus targetId="main-content" />
        {/*
         * A deployment with no database accepts a filing and loses it. The
         * homepage and the resident and admin workspaces all warned about that;
         * every other public page — including the one a visitor reaches from a
         * search result before filing — did not. It renders nothing at all when
         * storage is configured.
         */}
        <div className="mx-auto w-full max-w-[1200px] px-5 pt-4 empty:hidden sm:px-8">
          <StorageNotice configured={isDatabaseConfigured()} />
        </div>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}