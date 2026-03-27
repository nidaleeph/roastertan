import { redirect } from "next/navigation";

type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Session = {
  user: SessionUser;
} | null;

export function isAdmin(session: Session | { role: string } | null): boolean {
  if (!session) return false;
  if ("role" in session) return session.role === "ADMIN";
  return session.user?.role === "ADMIN";
}

export function canAccessCustomerRoutes(session: Session | null): boolean {
  if (!session) return false;
  return !!session.user?.id;
}

export async function getSession(): Promise<Session> {
  // Dynamically import to avoid circular deps; auth is initialized in modules/auth/index.ts
  const { auth } = await import("./index");
  return auth() as Promise<Session>;
}

export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return session.user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
