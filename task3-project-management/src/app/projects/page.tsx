import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProjectsDashboard from "@/components/ProjectsDashboard";
import type { Metadata } from "next";
import { isDone } from "@/lib/task-state";

export const metadata: Metadata = { title: "Projects | TaskNest" };

export const dynamic = "force-dynamic";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ drawer?: string; invite?: string; tab?: string; create?: string }> }) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const { drawer, invite, tab, create } = await searchParams;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } });
  if (!user) redirect("/login");

  const projects = await prisma.project.findMany({
    where: { members: { some: { userId } } },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      createdAt: true,
      updatedAt: true,
      members: {
        select: {
          role: true,
          userId: true,
          user: { select: { id: true, name: true, email: true } },
        },
      },
      columns: { where: { archivedAt: null }, select: { id: true, name: true, position: true } },
    },
  });

  const projectIds = projects.map((project) => project.id);
  const tasks = projectIds.length
    ? await prisma.taskCard.findMany({ where: { column: { projectId: { in: projectIds } } }, select: { id: true, title: true, columnId: true, position: true, assigneeId: true, completedAt: true } })
    : [];
  // Work out each project's card counts and the next card to work on.
  const summaries = new Map(projects.map((project) => {
    const columns = [...project.columns].sort((a, b) => a.position - b.position);
    const order = new Map(columns.map((column, index) => [column.id, index]));
    const cards = tasks
      .filter((task) => order.has(task.columnId))
      .sort((a, b) => order.get(a.columnId)! - order.get(b.columnId)! || a.position - b.position);
    const open = cards.filter((task) => !isDone(task, columns[order.get(task.columnId)!], columns));
    // Prefer a card that is already started (not in the first column).
    const next = open.find((task) => order.get(task.columnId)! > 0) ?? open[0];

    return [project.id, {
      cardCount: cards.length,
      doneCount: cards.length - open.length,
      assignedCount: open.filter((task) => task.assigneeId === userId).length,
      nextTask: next?.title ?? null,
    }] as const;
  }));

  return (
    <ProjectsDashboard
      user={user}
      projects={projects.map((project) => ({
        id: project.id,
        slug: project.slug,
        name: project.name,
        description: project.description,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
        role: project.members.find((member) => member.userId === userId)?.role ?? "MEMBER",
        members: project.members.map((member) => ({ id: member.user.id, name: member.user.name, email: member.user.email, role: member.role })),
        ...summaries.get(project.id)!,
      }))}
      initialDrawerId={drawer}
      initialInvite={invite === "1"}
      initialTab={tab === "settings" ? "settings" : "members"}
      initialCreate={create === "1"}
    />
  );
}
