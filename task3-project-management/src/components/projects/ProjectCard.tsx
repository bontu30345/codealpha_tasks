import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type Member = { id: string; name: string; email: string; role: "OWNER" | "MEMBER" };
export type Project = {
  id: string;
  slug: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  role: "OWNER" | "MEMBER";
  members: Member[];
  cardCount: number;
  doneCount: number;
  assignedCount: number;
  nextTask: string | null;
};

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
}

export default function ProjectCard({ project, onOpenWorkspace }: { project: Project; onOpenWorkspace: () => void }) {
  const percent = project.cardCount ? Math.round((project.doneCount / project.cardCount) * 100) : 0;
  const created = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(project.createdAt));
  const isOwner = project.role === "OWNER";

  return (
    <article className="relative flex flex-col gap-4 rounded-2xl border border-[#242d44] bg-[#161d2e] p-7 transition hover:border-[#34405f]">
      <div className="flex items-center justify-between">
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${isOwner ? "border-mint/35 bg-mint/10 text-mint" : "border-[#242d44] bg-ink text-slate-400"}`}>{project.role}</span>
        <button type="button" onClick={onOpenWorkspace} aria-label={`Open workspace for ${project.name}`} className="relative z-10 h-11 min-w-11 rounded-xl border border-transparent text-sm font-bold tracking-widest text-slate-400 hover:border-[#242d44] hover:text-white">•••</button>
      </div>
      <h2 className="flex items-center justify-between gap-3 text-[22px] font-bold leading-tight text-white">
        {/* The ::after layer makes the whole card clickable. */}
        <Link href={`/projects/${project.slug}/board`} className="min-w-0 break-words after:absolute after:inset-0 after:rounded-2xl">{project.name}</Link>
        <ArrowRight size={20} className="shrink-0 text-mint" aria-hidden="true" />
      </h2>
      <p className="line-clamp-2 min-h-12 text-slate-400">{project.description || "No description yet"}</p>
      <div className="mt-auto flex">
        {project.members.slice(0, 4).map((member, index) => (
          <span key={member.id} title={member.name} className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#161d2e] bg-[#2a3553] font-head text-xs font-extrabold text-white ${index ? "-ml-2" : ""}`}>{initials(member.name)}</span>
        ))}
        {project.members.length > 4 && <span className="ml-2 self-center text-xs text-slate-400">+{project.members.length - 4}</span>}
      </div>
      <p className="truncate text-sm text-white">{project.nextTask ? `Next: ${project.nextTask}` : project.cardCount ? "All tasks are done" : "No tasks yet"}</p>
      <div role="img" aria-label={`${project.doneCount} of ${project.cardCount} tasks done`} className="h-2 overflow-hidden rounded bg-[#1d2639]">
        <div className="h-full rounded bg-mint" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm text-slate-400">{project.doneCount} of {project.cardCount} done · {project.assignedCount} assigned to you · Created {created}</p>
    </article>
  );
}
