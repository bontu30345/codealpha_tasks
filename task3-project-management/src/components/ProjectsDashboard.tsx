"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckSquare2, FolderKanban, Search, Users, X } from "lucide-react";
import { api } from "@/lib/client-api";
import { defaultProjectWorkflowSentence } from "@/lib/project-defaults";
import AppHeader from "./AppHeader";
import { useToast } from "./Toast";
import ProjectCard, { initials, type Project } from "./projects/ProjectCard";
import { isDeleteConfirmed } from "@/lib/project-delete";

export default function ProjectsDashboard({ user, projects: initialProjects, initialDrawerId, initialInvite, initialTab = "members", initialCreate = false }: { user: { id: string; name: string; email: string }; projects: Project[]; initialDrawerId?: string; initialInvite?: boolean; initialTab?: "members" | "settings"; initialCreate?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [projects, setProjects] = useState(initialProjects);
  const [createOpen, setCreateOpen] = useState(initialCreate);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [drawerProject, setDrawerProject] = useState<Project | null>(null);
  const [drawerTab, setDrawerTab] = useState<"members" | "settings">("members");
  const [memberEmail, setMemberEmail] = useState("");
  const [drawerError, setDrawerError] = useState("");
  const [drawerBusy, setDrawerBusy] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTypedName, setDeleteTypedName] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "OWNER" | "MEMBER">("ALL");
  const [sort, setSort] = useState<"RECENT" | "NAME">("RECENT");
  const searchRef = useRef<HTMLInputElement>(null);
  const memberEmailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && deleteDialogOpen) { setDeleteDialogOpen(false); setDeleteTypedName(""); setDeleteError(""); return; }
      if (event.key === "Escape") { setCreateOpen(false); setDrawerProject(null); }
      if (event.key === "/" && !["INPUT", "TEXTAREA"].includes((event.target as HTMLElement)?.tagName)) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => { window.removeEventListener("keydown", close); };
  }, [deleteDialogOpen]);

  useEffect(() => {
    if (!initialDrawerId) return;
    const project = projects.find((item) => item.id === initialDrawerId);
    if (project) {
      setDrawerProject(project);
      setDrawerTab(initialTab === "settings" && project.role === "OWNER" ? "settings" : "members");
      if (initialInvite) {
        setDrawerTab("members");
        setTimeout(() => memberEmailRef.current?.focus(), 100);
      }
    }
  }, [initialDrawerId, initialInvite, initialTab, projects]);

  useEffect(() => {
    setProjects(initialProjects);
  }, [initialProjects]);

  const teammateIds = new Set(projects.flatMap((project) => project.members.filter((member) => member.id !== user.id).map((member) => member.id)));
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const ownedCount = projects.filter((project) => project.role === "OWNER").length;
  const assignedOpenCount = projects.reduce((sum, project) => sum + project.assignedCount, 0);
  const visibleProjects = projects
    .filter((project) => roleFilter === "ALL" || project.role === roleFilter)
    .filter((project) => project.name.toLowerCase().includes(search.toLowerCase()) || project.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === "RECENT"
      ? new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      : a.name.localeCompare(b.name));

  async function createProject(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!projectName.trim()) return setError("Enter a project name.");
    setBusy(true);
    try {
      const project = await api<{ id: string }>("/api/projects", { method: "POST", body: JSON.stringify({ name: projectName.trim(), description: projectDescription.trim() }) });
      router.push(`/projects/${project.id}/board`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create the project.");
      setBusy(false);
    }
  }

  async function addMember(event: FormEvent) {
    event.preventDefault();
    if (!drawerProject) return;
    setDrawerBusy(true); setDrawerError("");
    try {
      const member = await api<{ role: "OWNER" | "MEMBER"; user: { id: string; name: string; email: string } }>(`/api/projects/${drawerProject.id}/members`, { method: "POST", body: JSON.stringify({ email: memberEmail.trim(), role: "MEMBER" }) });
      setDrawerProject((current) => current ? {
        ...current,
        members: current.members.some((item) => item.id === member.user.id)
          ? current.members
          : [...current.members, { id: member.user.id, name: member.user.name, email: member.user.email, role: member.role }],
      } : current);
      setProjects((current) => current.map((project) => project.id === drawerProject.id && !project.members.some((item) => item.id === member.user.id)
        ? { ...project, members: [...project.members, { id: member.user.id, name: member.user.name, email: member.user.email, role: member.role }] }
        : project));
      setMemberEmail("");
      router.refresh();
    } catch (err) { setDrawerError(err instanceof Error ? err.message : "Couldn't add member."); }
    setDrawerBusy(false);
  }

  async function removeMember(memberId: string) {
    if (!drawerProject) return;
    const leaving = memberId === user.id;
    setDrawerBusy(true); setDrawerError("");
    try {
      await api(`/api/projects/${drawerProject.id}/members?userId=${encodeURIComponent(memberId)}`, { method: "DELETE" });
      if (leaving) {
        setProjects((current) => current.filter((project) => project.id !== drawerProject.id));
        setDrawerProject(null);
        router.refresh();
        setDrawerBusy(false);
        return;
      }
      setDrawerProject((current) => current ? { ...current, members: current.members.filter((member) => member.id !== memberId) } : current);
      setProjects((current) => current.map((project) => project.id === drawerProject.id
        ? { ...project, members: project.members.filter((member) => member.id !== memberId) }
        : project));
      router.refresh();
    } catch (err) { setDrawerError(err instanceof Error ? err.message : "Couldn't remove member."); }
    setDrawerBusy(false);
  }

  async function updateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!drawerProject || drawerBusy) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    setDrawerBusy(true); setDrawerError("");
    try {
      await api(`/api/projects/${drawerProject.id}`, { method: "PATCH", body: JSON.stringify({ name, description }) });
      const updated = { ...drawerProject, name, description };
      setDrawerProject(updated);
      setProjects((current) => current.map((project) => (project.id === updated.id ? updated : project)));
      toast({ message: "Changes saved.", type: "success" });
    } catch (err) { const message = err instanceof Error ? err.message : "Couldn't update project."; setDrawerError(message); toast({ message, type: "error" }); }
    finally { setDrawerBusy(false); }
  }

  async function deleteProject() {
    if (!drawerProject || !isDeleteConfirmed(deleteTypedName, drawerProject.name) || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await api(`/api/projects/${drawerProject.id}`, { method: "DELETE" });
      const deletedName = drawerProject.name;
      setProjects((current) => current.filter((project) => project.id !== drawerProject.id));
      setDeleteDialogOpen(false);
      setDeleteTypedName("");
      setDrawerProject(null);
      toast({ message: `${deletedName} deleted.`, type: "success" });
      router.refresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Couldn't delete the project.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0b101c] via-ink to-[#0b101c] text-slate-200">
      <AppHeader user={user} breadcrumb="Projects" />

      <div className="mx-auto max-w-[1200px] px-5 pb-24 pt-12 sm:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="mb-3 font-head text-xs font-bold uppercase tracking-[0.12em] text-mint">Your workspace</p>
            <h1 className="text-4xl font-extrabold text-white">Projects</h1>
            <p className="mt-3 text-slate-400">Welcome back, {firstName}. Manage your projects and keep your team moving forward.</p>
          </div>
          <button type="button" onClick={() => setCreateOpen(true)} className="min-h-12 rounded-xl bg-mint px-6 font-head font-bold text-ink hover:bg-[#8bf0c9]">+ New project</button>
        </div>

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { icon: FolderKanban, title: "Projects", number: projects.length, caption: `${ownedCount} you own, ${projects.length - ownedCount} you joined` },
            { icon: Users, title: "Teammates", number: teammateIds.size, caption: "People you work with" },
            { icon: CheckSquare2, title: "Assigned to you", number: assignedOpenCount, caption: "Open cards across all projects" },
          ].map((stat) => (
            <div key={stat.title} className="flex items-center gap-4 rounded-2xl border border-[#242d44] bg-[#0d121a] p-5">
              <stat.icon size={22} className="shrink-0 text-mint" aria-hidden="true" />
              <div className="min-w-0"><p className="text-xs font-semibold text-slate-400">{stat.title}</p><p className="font-head text-3xl font-extrabold text-white">{stat.number}</p><p className="truncate text-xs text-slate-400">{stat.caption}</p></div>
            </div>
          ))}
        </section>

        {projects.length > 0 && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-0 flex-[1_1_280px]">
                <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                <input ref={searchRef} value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search projects" placeholder="Search projects... (press /)" className="h-12 w-full rounded-xl border border-[#242d44] bg-[#0d121a] pl-11 pr-11 text-white placeholder:text-[#6b7892]" />
                {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-400"><X size={16} /></button>}
              </div>
              <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-2">
                {(["ALL", "OWNER", "MEMBER"] as const).map((filter) => (
                  <button key={filter} type="button" aria-pressed={roleFilter === filter} onClick={() => setRoleFilter(filter)} className={`min-h-11 rounded-full border px-5 text-sm font-semibold ${roleFilter === filter ? "border-mint bg-mint text-ink" : "border-[#242d44] bg-[#161d2e] text-slate-400 hover:text-white"}`}>{filter === "ALL" ? "All" : filter === "OWNER" ? "Owner" : "Member"}</button>
                ))}
              </div>
              <select value={sort} onChange={(event) => setSort(event.target.value as "RECENT" | "NAME")} aria-label="Sort projects" className="h-12 rounded-xl border border-[#242d44] bg-[#0d121a] px-4 text-sm text-white">
                <option value="RECENT">Recently updated</option><option value="NAME">Name (A–Z)</option>
              </select>
            </div>
            <p className="my-5 text-sm text-slate-400">{visibleProjects.length} project{visibleProjects.length === 1 ? "" : "s"}</p>
          </>
        )}

        {projects.length === 0 ? (
          <section className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-[#242d44] bg-[#161d2e] p-6 text-center">
            <p className="text-lg font-semibold text-white">No projects yet</p>
            <p className="mt-2 text-sm text-slate-400">Create your first project to start organizing work.</p>
            <button type="button" onClick={() => setCreateOpen(true)} className="mt-5 rounded-xl bg-mint px-5 py-3 font-head text-sm font-bold text-ink">Create your first project</button>
          </section>
        ) : visibleProjects.length === 0 ? (
          <section className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-[#242d44] bg-[#161d2e] p-6 text-center">
            <p className="text-lg font-semibold text-white">No projects match your search</p>
            <button type="button" onClick={() => { setSearch(""); setRoleFilter("ALL"); }} className="mt-5 rounded-xl border border-[#34405f] px-5 py-3 text-sm text-white hover:border-mint">Clear filters</button>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project) => (
              <ProjectCard key={project.id} project={project} onOpenWorkspace={() => { setDrawerProject(project); setDrawerTab("members"); setDrawerError(""); setConfirmLeave(false); }} />
            ))}
          </section>
        )}
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5" onMouseDown={(event) => event.target === event.currentTarget && setCreateOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="create-title" className="relative w-full max-w-lg rounded-xl border border-[#242d44] bg-[#0d121a] p-6 shadow-2xl">
            <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close" className="absolute right-5 top-5 text-slate-400 hover:text-white">✕</button>
            <h2 id="create-title" className="text-xl font-bold text-white">Create a project</h2>
            <p className="mt-2 text-sm text-slate-400">Give your team a clear home for the work. You can invite members next.</p>
            <form onSubmit={createProject} className="mt-5">
              <label htmlFor="project-name" className="text-sm text-slate-300">Project name</label>
              <input id="project-name" autoFocus value={projectName} onChange={(event) => { setProjectName(event.target.value); setError(""); }} maxLength={100} placeholder="e.g. Product launch" className="mt-2 h-12 w-full rounded-xl border border-[#242d44] bg-[#0d121a] px-4 text-sm text-slate-100 outline-none focus:border-[#6ee7b7] focus:ring-1 focus:ring-[#6ee7b7]" />
              <label htmlFor="project-description" className="mt-5 block text-sm text-slate-300">Description <span className="text-slate-400">(optional)</span></label>
              <textarea id="project-description" value={projectDescription} onChange={(event) => setProjectDescription(event.target.value)} rows={4} maxLength={2000} placeholder="What is this team setting out to achieve?" className="mt-2 w-full resize-none rounded-xl border border-[#242d44] bg-[#0d121a] px-4 py-3 text-sm text-slate-100 outline-none focus:border-[#6ee7b7] focus:ring-1 focus:ring-[#6ee7b7]" />
              <p className="mt-5 text-xs font-bold tracking-[0.18em] text-slate-400">STARTER WORKFLOW</p>
              <p className="mt-3 text-sm leading-6 text-slate-400">{defaultProjectWorkflowSentence()}</p>
              <div className="h-6 pt-2 text-sm text-rose-300" role="alert">{error}</div>
              <div className="mt-3 flex justify-end gap-3">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-sm text-slate-300">Cancel</button>
                <button type="submit" disabled={busy} className="rounded-xl bg-[#6ee7b7] px-5 py-2.5 text-sm font-bold text-[#071019] disabled:opacity-60">{busy ? "Creating…" : "Create project →"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {drawerProject && (
        <div className="fixed inset-0 z-40 bg-black/60" onMouseDown={(event) => event.target === event.currentTarget && setDrawerProject(null)}>
          <aside className="ml-auto h-full w-full max-w-md overflow-y-auto border-l border-[#242d44] bg-[#161d2e] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-mint/10 text-[#6ee7b7]">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2" /><path d="M3 19c0-4 3-6 6-6s6 2 6 6M15 14c3 0 5 2 5 5" /></svg>
              </div>
              <button type="button" onClick={() => setDrawerProject(null)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#6ee7b7]/60 text-slate-300">✕</button>
            </div>
            <h2 className="mt-6 text-2xl font-bold text-white">Project workspace</h2>
            <p className="mt-2 text-sm text-slate-400">{drawerProject.role === "OWNER" ? `Manage ${drawerProject.name} and the people working with you.` : `People working on ${drawerProject.name}`}</p>
            <div className="mt-6 flex gap-7 border-b border-[#242d44]">
              <button type="button" onClick={() => setDrawerTab("members")} className={`-mb-px min-h-11 border-b-2 font-semibold ${drawerTab === "members" ? "border-mint text-mint" : "border-transparent text-slate-400 hover:text-white"}`}>Members {drawerProject.members.length}</button>
              {drawerProject.role === "OWNER" && <button type="button" onClick={() => setDrawerTab("settings")} className={`-mb-px min-h-11 border-b-2 font-semibold ${drawerTab === "settings" ? "border-mint text-mint" : "border-transparent text-slate-400 hover:text-white"}`}>Settings</button>}
            </div>
            {drawerTab === "members" ? (
              <div className="mt-6">
                {drawerProject.role === "OWNER" && (
                  <form onSubmit={addMember}>
                    <label htmlFor="member-email" className="text-sm text-slate-300">Add by email</label>
                    <div className="mt-2 flex gap-2">
                      <input ref={memberEmailRef} id="member-email" type="email" value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="teammate@example.com" className="h-11 min-w-0 flex-1 rounded-lg border border-[#242d44] bg-[#0d121a] px-3 text-sm text-slate-100 outline-none focus:border-[#6ee7b7]" />
                      <button type="submit" disabled={drawerBusy} aria-label="Add member" className="h-11 w-11 rounded-lg bg-[#6ee7b7] text-xl text-[#071019] disabled:opacity-60">+</button>
                    </div>
                  </form>
                )}
                <div className="mt-6 space-y-2">
                  {drawerProject.members.map((member) => (
                      <div key={member.id} className="flex items-center rounded-lg border border-[#242d44] p-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2a3553] text-xs font-bold text-slate-200">{initials(member.name)}</span>
                        <div className="ml-3 min-w-0"><p className="text-sm font-semibold text-white">{member.name}{member.id === user.id && <span className="ml-2 text-xs text-slate-400">You</span>}</p><p className="truncate text-xs text-slate-400">{member.email}</p></div>
                        <span className="ml-auto rounded-full bg-mint/10 px-2 py-1 text-[10px] font-bold text-[#6ee7b7]">{member.role}</span>
                        {drawerProject.role === "OWNER" && member.role !== "OWNER" && member.id !== user.id && <button type="button" onClick={() => removeMember(member.id)} className="ml-2 text-slate-400 hover:text-red-400" aria-label={`Remove ${member.name}`}>×</button>}
                      </div>
                  ))}
                </div>
                {drawerProject.role === "MEMBER" && (confirmLeave ? (
                  <div className="mt-5 rounded-xl border border-red-400/35 p-4">
                    <p className="text-sm text-white">Leave this project? The owner would need to add you again.</p>
                    <div className="mt-3 flex gap-3">
                      <button type="button" onClick={() => void removeMember(user.id)} disabled={drawerBusy} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Yes, leave</button>
                      <button type="button" onClick={() => setConfirmLeave(false)} className="px-4 py-2 text-sm text-slate-300">Cancel</button>
                    </div>
                  </div>
                ) : <button type="button" onClick={() => setConfirmLeave(true)} className="mt-5 text-sm text-rose-300 hover:text-rose-200">Leave project</button>)}
                <div className="mt-3 min-h-5 text-sm text-rose-300" role="alert">{drawerError}</div>
              </div>
            ) : (
              drawerProject.role === "OWNER" ? (
                <form onSubmit={updateProject} className="mt-6">
                  <label className="text-sm text-slate-300" htmlFor="drawer-name">Project name</label>
                  <input id="drawer-name" name="name" defaultValue={drawerProject.name} className="mt-2 h-11 w-full rounded-lg border border-[#242d44] bg-[#0d121a] px-3 text-sm text-white" />
                  <label className="mt-5 block text-sm text-slate-300" htmlFor="drawer-description">Description</label>
                  <textarea id="drawer-description" name="description" defaultValue={drawerProject.description} rows={4} className="mt-2 w-full rounded-lg border border-[#242d44] bg-[#0d121a] p-3 text-sm text-white" />
                  <button disabled={drawerBusy} className="mt-4 rounded-lg bg-[#6ee7b7] px-4 py-2 text-sm font-bold text-[#071019] disabled:cursor-not-allowed disabled:opacity-60">{drawerBusy ? "Saving..." : "Save changes"}</button>
                  <div className="mt-3 text-sm text-rose-300" role="alert">{drawerError}</div>
                  <div className="mt-8 rounded-2xl border border-red-400/35 p-6">
                    <h3 className="text-sm font-bold text-red-400">Danger zone</h3>
                    <p className="mt-2 text-sm text-slate-400">Permanently remove this project and all of its work.</p>
                    <button type="button" onClick={() => { setDeleteTypedName(""); setDeleteError(""); setDeleteDialogOpen(true); }} className="mt-4 rounded-lg border border-red-500/60 px-4 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10">Delete project</button>
                  </div>
                </form>
              ) : <p className="mt-6 text-sm text-slate-400">Only project owners can change settings.</p>
            )}
          </aside>
        </div>
      )}
      {deleteDialogOpen && drawerProject && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 px-5" onMouseDown={(event) => event.target === event.currentTarget && !deleteBusy && setDeleteDialogOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="delete-project-title" className="w-full max-w-lg rounded-xl border border-red-500/30 bg-[#0d121a] p-6 shadow-2xl">
            <h2 id="delete-project-title" className="text-xl font-bold text-white">Delete project permanently?</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">This permanently removes all cards, comments, and every member's access to <strong className="text-white">{drawerProject.name}</strong>. This cannot be undone.</p>
            <label htmlFor="delete-project-name" className="mt-5 block text-sm text-slate-300">Type <strong className="text-white">{drawerProject.name}</strong> to confirm</label>
            <input id="delete-project-name" autoFocus value={deleteTypedName} onChange={(event) => setDeleteTypedName(event.target.value)} disabled={deleteBusy} className="mt-2 h-11 w-full rounded-lg border border-[#242d44] bg-[#0d121a] px-3 text-sm text-white outline-none focus:border-red-400" />
            <div className="mt-3 min-h-5 text-sm text-rose-300" role="alert">{deleteError}</div>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" disabled={deleteBusy} onClick={() => { setDeleteDialogOpen(false); setDeleteTypedName(""); setDeleteError(""); }} className="px-4 py-2 text-sm text-slate-300 disabled:opacity-60">Cancel</button>
              <button type="button" disabled={!isDeleteConfirmed(deleteTypedName, drawerProject.name) || deleteBusy} onClick={() => void deleteProject()} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{deleteBusy ? "Deleting..." : "Delete project"}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
