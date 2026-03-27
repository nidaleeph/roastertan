export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dark-base via-dark-base to-primary/20 px-4">
      {children}
    </div>
  );
}
