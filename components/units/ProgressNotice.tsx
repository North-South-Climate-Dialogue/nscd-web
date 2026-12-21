import Link from "next/link";
import type { UnitProgressState } from "@/hooks/useUnitProgress";

/** Tells signed-out players where progress lives, and reports load errors. */
export default function ProgressNotice({
  state,
  onRetry,
}: {
  state: UnitProgressState;
  onRetry: () => void;
}) {
  const linkStyle =
    "font-semibold text-ink border-b-2 border-coral hover:text-coral transition-colors";

  if (state.status === "error") {
    return (
      <p role="alert" className="mt-5 text-ink text-[15px] leading-[1.55]">
        We couldn&apos;t load your progress.{" "}
        <button type="button" onClick={onRetry} className={linkStyle}>
          Try again
        </button>
      </p>
    );
  }
  if (state.status === "ready" && !state.signedIn) {
    return (
      <p className="mt-5 text-ink/80 text-[15px] leading-[1.55]">
        Your progress is saved in this browser only.{" "}
        <Link href="/signup" className={linkStyle}>
          Sign up
        </Link>{" "}
        to keep it on every device.
      </p>
    );
  }
  return null;
}
