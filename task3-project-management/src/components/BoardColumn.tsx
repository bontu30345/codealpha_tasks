"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MoreHorizontal } from "lucide-react";
import type { Column } from "@/types/board";
import TaskCard from "./TaskCard";
import { btnCls, inputCls } from "./ui";
import { TASKS_PER_COLUMN } from "@/lib/board-limits";
type Props = { column: Column; onOpen: (id: string) => void; onDeleteTask?: (id: string) => void; onDragStart: (id: string) => void;
  onDropTask: (columnId: string, dropOnTaskId: string | null) => void; onCreate: (columnId: string, title: string) => Promise<boolean>;
  onRename: (columnId: string, name: string) => void; onArchive: (columnId: string) => void; onDuplicateTask?: (task: import("@/types/board").Task) => void; openTaskId?: string | null;
  slug?: string; columns?: Column[]; onOpenFocus?: (id: string, focus: "assignee" | "dueDate" | "column") => void; onRenameTask?: (taskId: string, title: string) => Promise<boolean>; onMoveTask?: (taskId: string, columnId: string) => Promise<boolean>; onDragEnd?: () => void };
export default function BoardColumn({ column, onOpen, onDeleteTask, onDragStart, onDropTask, onCreate, onRename, onArchive, onDuplicateTask, openTaskId, slug, columns = [], onOpenFocus, onRenameTask, onMoveTask, onDragEnd }: Props) {
  const [over, setOver] = useState(false);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(column.name);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (adding) inputRef.current?.focus(); }, [adding]);
  async function add(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    if (await onCreate(column.id, title.trim())) setTitle("");
    setBusy(false);
    inputRef.current?.focus();
  }
  function rename(e: FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (name && name !== column.name) onRename(column.id, name);
    setRenaming(false);
  }
  return (
    <section aria-label={column.name}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDragEnd={() => { setOver(false); onDragEnd?.(); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); onDropTask(column.id, null); }}
      className={`flex h-fit max-h-[calc(100dvh-16rem)] flex-col self-start rounded-2xl border bg-[#0d121a] p-3 ${over ? "border-2 border-[#6ee7b7] bg-[#1b2830]" : "border-[#242d44]"}`}>
      {renaming ? (
        <form onSubmit={rename} className="mb-3">
          <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setRenaming(false); }} maxLength={100} aria-label="List name" className={inputCls} />
          <div className="mt-2 flex gap-2">
            <button className={btnCls}>Save name</button>
            <button type="button" onClick={() => setRenaming(false)} className="px-3 text-sm text-slate-400">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="flex items-center gap-2 font-bold text-white">
            {column.name}
            <span className="rounded-full border border-[#242d44] px-2 text-xs font-bold text-slate-400">{column.tasks.length}</span>
          </h2>
          <div className="relative">
            <button type="button" aria-label={`Column menu for ${column.name}`} aria-expanded={menu} onClick={() => { setMenu((v) => !v); setConfirmArchive(false); }} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#161d2e]"><MoreHorizontal size={18} /></button>
            {menu && (
              <div className="absolute right-0 z-20 w-52 rounded-xl border border-[#242d44] bg-[#161d2e] p-1 text-sm shadow-xl">
                {confirmArchive ? (
                  <div className="p-2">
                    <p className="text-white">Archive this list and hide its cards?</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => { setMenu(false); onArchive(column.id); }} className="rounded-lg bg-red-600 px-3 py-2 font-bold text-white">Archive</button>
                      <button type="button" onClick={() => setConfirmArchive(false)} className="px-2 text-slate-300">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button type="button" onClick={() => { setNewName(column.name); setRenaming(true); setMenu(false); }} className="w-full rounded-lg px-3 py-2 text-left text-slate-200 hover:bg-[#1d2639]">Rename</button>
                    <button type="button" onClick={() => setConfirmArchive(true)} className="w-full rounded-lg px-3 py-2 text-left text-rose-300 hover:bg-[#1d2639]">Archive</button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {typeof column.taskCount === "number" && column.taskCount > TASKS_PER_COLUMN && (
        <p className="mb-3 text-xs text-amber-300">Showing the first 200 cards</p>
      )}
      <ul className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain" onDragOver={(e) => e.preventDefault()}>
        {column.tasks.map((t) => <TaskCard key={t.id} task={t} columnName={column.name} columns={columns} slug={slug} onOpen={onOpen} onOpenFocus={onOpenFocus} onRenameTask={onRenameTask} onMove={onMoveTask} onDelete={onDeleteTask} onDuplicate={onDuplicateTask} selected={openTaskId === t.id} onDragStart={onDragStart} onDropOn={(id) => onDropTask(column.id, id)} />)}
        {column.tasks.length === 0 && <li className="min-h-[3rem] rounded-lg border border-dashed border-[#34405f] px-3 py-3 text-center text-sm text-slate-400">Drop cards here</li>}
      </ul>
      {adding ? (
        <form onSubmit={add} className="mt-2">
          <input ref={inputRef} value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setAdding(false); setTitle(""); } }} maxLength={200} placeholder="Card title" aria-label={`Add a card to ${column.name}`} className={`${inputCls} h-9 text-sm`} />
          <div className="mt-2 flex items-center gap-2">
            <button disabled={busy || !title.trim()} className={`${btnCls} h-9 px-3 py-1.5 text-sm`}>Add card</button>
            <button type="button" aria-label="Close add card form" onClick={() => { setAdding(false); setTitle(""); }} className="flex h-9 w-9 items-center justify-center rounded-md text-lg text-slate-400 hover:bg-[#1d2639] hover:text-white">×</button>
          </div>
        </form>
      ) : <button onClick={() => setAdding(true)} className="mt-3 min-h-11 w-full rounded-xl border border-dashed border-[#34405f] text-sm font-semibold text-mint hover:border-mint">+ Add a card</button>}
    </section>
  );
}
