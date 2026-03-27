import { CustomerNav } from "@/components/layouts/customer-nav";
import { AnnouncementBanner } from "@/components/layouts/announcement-banner";
import { getBusinessConfig } from "@/modules/menu/config";
import { getSession } from "@/modules/auth/helpers";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [config, session] = await Promise.all([
    getBusinessConfig(),
    getSession(),
  ]);

  return (
    <>
      <AnnouncementBanner
        text={config.announcementText ?? ""}
        active={config.announcementActive}
      />
      <CustomerNav user={session?.user} />
      <main className="flex-1">{children}</main>
    </>
  );
}
