/**
 * Runs once per server start. Resumes any media optimization jobs that were
 * queued (or interrupted) before the previous process stopped.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Skip during `next build` — there is no long-lived server to run jobs.
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const timer = setTimeout(async () => {
    try {
      const { dispatchMediaProcessing } = await import("@/lib/media-processing");
      dispatchMediaProcessing();
    } catch (error) {
      console.error("[media] could not resume optimization queue:", error);
    }
  }, 5_000);
  timer.unref?.();
}
