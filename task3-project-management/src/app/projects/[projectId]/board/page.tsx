import { notFound, redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { loadBoard } from "@/lib/board-query";
import { idParam } from "@/lib/validators";
import KanbanBoard from "@/components/KanbanBoard";
import AppHeader from "@/components/AppHeader";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const userId = await currentUserId();
  if (!userId) return { title: "Project | TaskNest" };
  const project = await prisma.project.findFirst({
    where: { OR: [{ id: projectId }, { slug: projectId }], members: { some: { userId } } },
    select: { name: true },
  });
  return { title: project ? `${project.name} | TaskNest` : "Project | TaskNest" };
}
export default async function BoardPage({ params, searchParams }: { params: Promise<{ projectId: string }>; searchParams: Promise<{ card?: string; task?: string }> }) {
  const { projectId: routeProject } = await params;
  const { card, task } = await searchParams;
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const project = await prisma.project.findFirst({ where: { OR: [{ id: routeProject }, { slug: routeProject }] }, select: { id: true, slug: true } });
  if (!project) notFound();
  const openCard = card ?? task;
  if (routeProject !== project.slug) redirect(`/projects/${project.slug}/board${openCard ? `?card=${encodeURIComponent(openCard)}` : ""}`);
  const projectId = project.id;
  if (!idParam.safeParse(projectId).success) notFound();
  const board = await loadBoard(projectId, userId);
  if (!board) notFound(); // non-member and missing project look identical
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } });
  if (!user) redirect("/login");
  return (
    <main className="flex min-h-dvh flex-col bg-gradient-to-b from-[#0b101c] via-ink to-[#0b101c]">
      <AppHeader user={user} breadcrumb={board.name} projectId={projectId} />
      <div className="mx-auto flex min-h-0 w-full max-w-[1280px] flex-1 flex-col px-4 py-8 sm:px-12">
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <div className="mr-auto min-w-0">
            
            <h1 className="truncate text-3xl font-extrabold text-white sm:text-4xl">{board.name}</h1>
          </div>
          <Link href={`/projects?drawer=${projectId}`} aria-label="Open project members" className="flex min-h-11 items-center">
            <span className="flex -space-x-2">
              {(board.members ?? []).slice(0, 5).map((member) => (
                <span key={member.id} title={member.name} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#06090e] bg-[#6ee7b7] text-xs font-bold text-[#071019]">
                  {member.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                </span>
              ))}
              {(board.members?.length ?? 0) > 5 && <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#06090e] bg-[#27304a] text-xs text-slate-200">+{(board.members?.length ?? 0) - 5}</span>}
            </span>
          </Link>
          <Link href={`/projects?drawer=${projectId}&invite=1`} className="flex min-h-12 items-center rounded-xl bg-mint px-6 font-head font-bold text-ink hover:bg-[#8bf0c9]">Invite</Link>
        </div>
        <KanbanBoard initial={board} userId={userId} initialOpenId={card ?? task} />
      </div>
    </main>
  );
}
