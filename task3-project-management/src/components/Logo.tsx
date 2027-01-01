export const APP_NAME = "TaskNest";

/** Logo mark (three board columns) with the app name. Used on every screen. */
export default function Logo({ hideNameOnMobile = false }: { hideNameOnMobile?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-end justify-center gap-[3px] rounded-[10px] bg-mint p-[7px]">
        <i className="block h-[11px] w-1 rounded-sm bg-ink" />
        <i className="block h-[18px] w-1 rounded-sm bg-ink" />
        <i className="block h-[13px] w-1 rounded-sm bg-ink" />
      </span>
      <span className={`font-head text-xl font-extrabold tracking-tight text-white ${hideNameOnMobile ? "hidden sm:inline" : ""}`}>{APP_NAME}</span>
    </span>
  );
}
