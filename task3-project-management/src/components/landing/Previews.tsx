import { MessageSquare } from "lucide-react";

/** Small picture-only previews used on the home page. They are examples, not live data. */

type Card = { title: string; due?: string; dueSoon?: boolean; who?: string[]; comments?: number; done?: boolean };

const COLUMNS: { name: string; cards: Card[] }[] = [
  { name: "Backlog", cards: [{ title: "Set up project invites", due: "Due Jan 14", comments: 2 }, { title: "Plan the sprint", who: ["AL"], comments: 1 }] },
  { name: "In Progress", cards: [{ title: "Card comment thread", who: ["BN"], comments: 3 }, { title: "Owner and member roles", due: "Due Jan 16", dueSoon: true, who: ["SK"] }] },
  { name: "Review", cards: [{ title: "Live card moves", who: ["AL", "BN"], comments: 2 }] },
  { name: "Done", cards: [{ title: "Create first project", due: "Done", comments: 1, done: true }, { title: "Drag and drop cards", who: ["BN"], comments: 2, done: true }] },
];

// Each person keeps the same avatar color everywhere.
const AVATAR_COLORS: Record<string, string> = { AL: "bg-mint text-ink", BN: "bg-[#8fa2d4] text-ink" };

export function Avatar({ initials }: { initials: string }) {
  return (
    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#1d2639] font-head text-[10px] font-extrabold ${AVATAR_COLORS[initials] ?? "bg-[#2a3553] text-white"}`}>
      {initials}
    </span>
  );
}

export function BoardPreview() {
  return (
    <div role="img" aria-label="Example board with Backlog, In Progress, Review and Done columns" className="overflow-hidden rounded-2xl border border-[#242d44] bg-ink shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between border-b border-[#242d44] bg-[#161d2e] px-4 py-3">
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="flex gap-1.5">
            {[1, 2, 3].map((dot) => <i key={dot} className="h-2.5 w-2.5 rounded-full bg-[#34405f]" />)}
          </span>
          <span className="font-head text-sm font-bold text-white">Board</span>
        </span>
        <span className="flex items-center gap-2 text-xs font-semibold text-mint"><i className="h-2 w-2 rounded-full bg-mint" />Live</span>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[560px] grid-cols-4 gap-2 p-3">
          {COLUMNS.map((column) => (
            <div key={column.name} className="rounded-xl border border-[#242d44] bg-[#161d2e] p-2">
              <p className="mb-2 flex items-center justify-between gap-1 whitespace-nowrap font-head text-xs font-bold text-white">
                {column.name}
                <span className="rounded-full border border-[#242d44] bg-ink px-1.5 text-[11px] font-semibold text-slate-400">{column.cards.length}</span>
              </p>
              {column.cards.map((card) => (
                <div key={card.title} className={`mb-2 rounded-lg border p-2 ${card.done ? "border-mint/30 bg-mint/10" : "border-[#2a3553] bg-[#1d2639]"}`}>
                  <p className={`text-[13px] font-medium leading-snug ${card.done ? "text-slate-400 line-through" : "text-white"}`}>{card.title}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                    {card.due && <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${card.dueSoon ? "bg-[#fcd58a]/10 text-[#fcd58a]" : "bg-mint/15 text-mint"}`}>{card.due}</span>}
                    {card.who && <span className="flex -space-x-1">{card.who.map((w) => <Avatar key={w} initials={w} />)}</span>}
                    {card.comments && (
                      <span className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                        <MessageSquare size={13} aria-hidden="true" />{card.comments}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const NOTIFICATIONS = [
  { who: "AL", text: "Alice assigned you a card" },
  { who: "BN", text: "Bontu commented on Live card moves" },
  { who: "SK", text: "Sam moved Drag and drop cards to Done" },
];

export function RealtimePreview() {
  return (
    <div className="grid gap-5">
      <div role="img" aria-label="Example notification list" className="overflow-hidden rounded-2xl border border-[#242d44] bg-[#161d2e]">
        <p className="border-b border-[#242d44] px-5 py-4 font-head font-bold text-white">Notifications</p>
        {NOTIFICATIONS.map((item) => (
          <div key={item.text} className="flex items-center gap-3 border-b border-[#242d44] px-5 py-3 last:border-0">
            <Avatar initials={item.who} />
            <p className="flex-1 text-sm text-white">{item.text}</p>
            <i className="h-2 w-2 shrink-0 rounded-full bg-mint" />
          </div>
        ))}
      </div>
      <div role="img" aria-label="Example card with a comment thread" className="rounded-2xl border border-[#242d44] bg-[#161d2e] p-5">
        <p className="font-head text-lg font-bold text-white">Live card moves</p>
        <div className="mt-3 grid gap-3">
          {[["AL", "Alice", "Looks right. Can you check the reconnect case?"], ["BN", "Bontu", "Checked. The card moved on both boards."]].map(([who, name, text]) => (
            <div key={who} className="flex gap-3">
              <Avatar initials={who} />
              <p className="flex-1 rounded-xl border border-[#242d44] bg-[#0b101c] px-3 py-2 text-sm text-slate-200">
                <b className="block text-xs text-mint">{name}</b>{text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
