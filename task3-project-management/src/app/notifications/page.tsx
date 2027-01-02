import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import NotificationsList from "@/components/NotificationsList";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notifications | TaskNest" };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } });
  if (!user) redirect("/login");

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0b101c] via-ink to-[#0b101c] text-slate-200">
      <AppHeader user={user} breadcrumb="Notifications" />
      <div className="mx-auto max-w-[800px] px-5 pb-24 pt-12">
        <Link href="/projects" className="mb-3 inline-flex min-h-11 items-center font-semibold text-mint">← Back to projects</Link>
        <NotificationsList />
      </div>
    </main>
  );
}
