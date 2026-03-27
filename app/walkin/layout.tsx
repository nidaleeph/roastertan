import { WalkinNav } from "@/components/walkin/walkin-nav";

export default async function WalkinLayout({ children }: { children: React.ReactNode }) {
  const { prisma } = await import("@/lib/prisma");
  const config = await prisma.businessConfig.findFirst();

  return (
    <>
      <WalkinNav businessName={config?.businessName ?? "Roaster Tan"} />
      <main className="flex-1 max-w-4xl mx-auto px-4 py-6 w-full">{children}</main>
    </>
  );
}
