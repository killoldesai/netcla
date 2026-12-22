import { startWorker, closeWorkerPool } from "./worker-core";

async function main() {
  const worker = await startWorker();
  process.on("SIGTERM", worker.stop);
  process.on("SIGINT", worker.stop);
  await worker.done;
  await closeWorkerPool();
}
if (process.env.NODE_ENV !== "test")
  main().catch(() => {
    console.error("Worker startup failed");
    process.exit(1);
  });
