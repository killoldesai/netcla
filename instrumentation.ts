export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { launchProblems } = await import("./src/launch-check");
  for (const problem of launchProblems()) console.error(`[launch-check] ${problem}`);
  // Hosts that run only the web app can set RUN_WORKER=1 to process generation jobs in this process instead of a separate worker.
  if (process.env.RUN_WORKER === "1" && process.env.DATABASE_URL) {
    const { startWorker } = await import("./src/worker-core");
    startWorker().then(
      () => console.log("[worker] generation worker started in the web process"),
      () => console.error("[worker] could not start; set RUN_WORKER=0 or fix the database connection"),
    );
  }
}
