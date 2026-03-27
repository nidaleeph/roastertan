import { redirect } from "next/navigation";
import { getSession } from "@/modules/auth/helpers";
import { getBusinessConfig } from "@/modules/menu/config";
import { CartProvider } from "@/components/cart/cart-provider";
import { AnnouncementBanner } from "@/components/layouts/announcement-banner";
import { CustomerNav } from "@/components/layouts/customer-nav";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, config] = await Promise.all([
    getSession(),
    getBusinessConfig(),
  ]);

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <CartProvider>
      <AnnouncementBanner
        text={config.announcementText ?? ""}
        active={config.announcementActive}
      />
      <CustomerNav user={session.user} />
      <main className="flex-1">{children}</main>
    </CartProvider>
  );
}
