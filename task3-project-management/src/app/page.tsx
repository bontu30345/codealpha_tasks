import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Archive, ArrowRight, Bell, CalendarDays, CheckSquare2, Code, Columns3, FolderPlus, Lock, Menu, MessageSquare, Move, Zap } from "lucide-react";
import Logo from "@/components/Logo";
import { BoardPreview, RealtimePreview } from "@/components/landing/Previews";
import { currentUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "TaskNest | Plan together. Ship together." };

const GITHUB_URL = "https://github.com/bontu30345/codealpha_tasks";

const NAV = [
  ["#features", "Features"],
  ["#how", "How it works"],
  ["#realtime", "Real-time"],
  ["#tech", "Tech"],
];

const HIGHLIGHTS = [
  { icon: FolderPlus, title: "Create group projects", text: "Add teammates who have an account, using their email. The creator is the owner." },
  { icon: CheckSquare2, title: "Assign tasks", text: "Assign a card to a teammate so everyone knows who is working on it." },
  { icon: MessageSquare, title: "Comment inside tasks", text: "Discuss work right on the card, where the task lives." },
];

const STEPS = [
  { title: "Create a project", text: "Start a group project to hold your team's board and cards." },
  { title: "Add your team", text: "Ask teammates to create an account, then add them by email." },
  { title: "Move cards to Done", text: "Drag each card across the columns as the work moves forward." },
];

const FEATURES = [
  { icon: Columns3, title: "Kanban boards with drag and drop", text: "Organise work into columns and move each card with a drag." },
  { icon: CalendarDays, title: "Due dates and done state", text: "Set a due date, then mark the card done when it is finished." },
  { icon: Bell, title: "Notifications bell", text: "See when teammates assign you a card or comment on your work." },
  { icon: Zap, title: "Live updates with WebSockets", text: "Board changes reach every open browser as they happen." },
  { icon: Lock, title: "Secure accounts", text: "Each person signs in and sees only the projects they belong to." },
  { icon: Archive, title: "Add, rename and archive lists", text: "Shape your columns as your process changes." },
];

const TOOLS = ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Socket.IO", "Tailwind CSS"];

const primaryBtn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-mint px-6 font-head font-bold text-ink hover:bg-[#8bf0c9]";
const lineBtn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#34405f] px-6 font-head font-bold text-white hover:border-mint hover:text-mint";
const panel = "rounded-2xl border border-[#242d44] bg-[#161d2e]";

function SectionTitle({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  return (
    <div className="text-center">
      <p className="mb-4 font-head text-sm font-bold uppercase tracking-[0.12em] text-mint">{eyebrow}</p>
      <h2 className="text-3xl font-extrabold text-white sm:text-5xl">{children}</h2>
    </div>
  );
}

function IconTile({ icon: Icon }: { icon: typeof Bell }) {
  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#242d44] bg-ink text-mint">
      <Icon aria-hidden="true" size={22} />
    </span>
  );
}

export default async function Home() {
  const signedIn = Boolean(await currentUserId());
  const appHref = signedIn ? "/projects" : "/login";
  const appLabel = signedIn ? "Open the app" : "Sign in";

  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-[#0b101c] via-ink to-[#0b101c]">
      <header className="sticky top-0 z-40 border-b border-[#242d44] bg-ink/95">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-6">
          <Link href="/" aria-label="TaskNest home"><Logo /></Link>
          <nav aria-label="Main" className="hidden gap-8 text-[15px] font-medium text-slate-400 md:flex">
            {NAV.map(([href, label]) => <a key={href} href={href} className="hover:text-white">{label}</a>)}
          </nav>
          <div className="flex items-center gap-3">
            <Link href={appHref} className={`${primaryBtn} !min-h-11 !px-4 text-sm`}>{appLabel}</Link>
            <details className="relative md:hidden">
              <summary aria-label="Open menu" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-xl border border-[#242d44] bg-[#161d2e] text-white"><Menu size={20} aria-hidden="true" /></summary>
              <nav aria-label="Mobile" className={`${panel} absolute right-0 mt-2 grid w-48 p-2`}>
                {NAV.map(([href, label]) => <a key={href} href={href} className="rounded-lg px-3 py-3 text-white hover:bg-[#1d2639]">{label}</a>)}
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-6">
        <section className="grid items-center gap-12 py-14 lg:grid-cols-[1fr_1.2fr] lg:py-24">
          <div className="min-w-0">
            <h1 className="text-5xl font-extrabold leading-[1.02] text-white sm:text-7xl">Plan together. <span className="text-mint">Ship together.</span></h1>
            <p className="mt-6 max-w-lg text-lg text-slate-400">Create group projects, assign cards, comment inside tasks, and watch your board update live.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={signedIn ? "/projects" : "/register"} className={primaryBtn}>{signedIn ? "Open the app" : "Create an account"}<ArrowRight size={18} aria-hidden="true" /></Link>
              <a href={GITHUB_URL} className={lineBtn}><Code size={18} aria-hidden="true" />View the code</a>
            </div>
          </div>
          <div className="relative min-w-0">
            <div aria-hidden="true" className="pointer-events-none absolute -inset-10 bg-[radial-gradient(closest-side,rgba(110,231,183,0.2),transparent)]" />
            <div className="relative"><BoardPreview /></div>
          </div>
        </section>

        <section id="features" className="scroll-mt-24 py-16">
          <SectionTitle eyebrow="What you can do">Built for what teams need</SectionTitle>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {HIGHLIGHTS.map((item) => (
              <article key={item.title} className={`${panel} p-8`}>
                <IconTile icon={item.icon} />
                <h3 className="mt-5 text-2xl font-extrabold text-white">{item.title}</h3>
                <p className="mt-3 text-slate-400">{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-24 py-16">
          <SectionTitle eyebrow="How it works">From first card to finished work</SectionTitle>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className={`${panel} p-8`}>
                <p className="font-head text-5xl font-extrabold text-mint">0{index + 1}</p>
                <h3 className="mt-6 text-xl font-extrabold text-white">{step.title}</h3>
                <p className="mt-3 text-slate-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="py-16">
          <SectionTitle eyebrow="Features">Everything a team board needs</SectionTitle>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((item) => (
              <article key={item.title} className={`${panel} p-7`}>
                <IconTile icon={item.icon} />
                <h3 className="mt-5 text-lg font-extrabold text-white">{item.title}</h3>
                <p className="mt-3 text-slate-400">{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="realtime" className="grid scroll-mt-24 items-center gap-12 py-20 lg:grid-cols-2">
          <div>
            <p className="mb-4 font-head text-sm font-bold uppercase tracking-[0.12em] text-mint">Real-time</p>
            <h2 className="text-3xl font-extrabold text-white sm:text-5xl">See changes the moment they happen</h2>
            <ul className="mt-8 grid gap-4 text-lg font-medium text-white">
              <li className="flex gap-3"><Move className="mt-1 shrink-0 text-mint" size={20} aria-hidden="true" />Card moves show on every open board.</li>
              <li className="flex gap-3"><Bell className="mt-1 shrink-0 text-mint" size={20} aria-hidden="true" />Notifications arrive when a teammate acts.</li>
            </ul>
          </div>
          <RealtimePreview />
        </section>

        <section id="tech" className="scroll-mt-24 py-16">
          <SectionTitle eyebrow="Built with">The tools behind the board</SectionTitle>
          <ul className="mt-12 flex flex-wrap justify-center gap-3">
            {TOOLS.map((tool) => <li key={tool} className={`${panel} px-6 py-3 font-head font-bold text-white`}>{tool}</li>)}
          </ul>
        </section>

        <section className="py-16">
          <SectionTitle eyebrow="About this project">A CodeAlpha internship project</SectionTitle>
          <p className={`${panel} mx-auto mt-12 max-w-3xl p-8 text-lg leading-relaxed text-white`}>
            This project is Task 3 of the CodeAlpha Full Stack Development Internship: a collaborative tool for group projects, Kanban boards, task comments and live updates. It was built by Bontu.
          </p>
        </section>

        <section className="border-t border-[#242d44] py-24 text-center">
          <h2 className="text-4xl font-extrabold text-white sm:text-6xl">See it in action</h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href={appHref} className={primaryBtn}>{appLabel}<ArrowRight size={18} aria-hidden="true" /></Link>
            <a href={GITHUB_URL} className={lineBtn}><Code size={18} aria-hidden="true" />View the code</a>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#242d44] bg-ink">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-5 px-6 py-9">
          <Logo />
          <a href={GITHUB_URL} className="font-medium text-slate-400 hover:text-mint">GitHub</a>
          <p className="text-slate-400">Built for the CodeAlpha Internship</p>
        </div>
      </footer>
    </div>
  );
}
