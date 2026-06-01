import crypto from "node:crypto";

/**
 * Tiny in-memory job queue. Jobs run FIFO with a small concurrency cap so a
 * burst of requests doesn't thrash the CPU (render is the heavy part). The UI
 * polls /api/job/:id for live stage + progress instead of blocking on one call.
 *
 * In-memory is fine for a single-process local app; for multi-instance prod,
 * swap this for Redis/BullMQ — the Job shape and the runner contract stay the same.
 */

export type JobStage = "queued" | "directing" | "rendering" | "done" | "error";

export type Job = {
  id: string;
  stage: JobStage;
  label: string;
  progress: number; // 0..1, meaningful during "rendering"
  result?: Record<string, unknown>;
  error?: string;
  createdAt: number;
};

export type JobUpdate = (patch: Partial<Pick<Job, "stage" | "label" | "progress">>) => void;
export type JobRunner = (update: JobUpdate) => Promise<Record<string, unknown>>;

const jobs = new Map<string, Job>();
const queue: Array<{ id: string; runner: JobRunner }> = [];
const CONCURRENCY = 1; // local render is CPU-bound; serial keeps clips fast & predictable
let active = 0;

export function getJob(id: string): Job | undefined {
  return jobs.get(id);
}

export function enqueue(runner: JobRunner): string {
  const id = crypto.randomBytes(6).toString("hex");
  jobs.set(id, { id, stage: "queued", label: "Menunggu antrean…", progress: 0, createdAt: Date.now() });
  queue.push({ id, runner });
  pump();
  return id;
}

function pump(): void {
  while (active < CONCURRENCY && queue.length > 0) {
    const { id, runner } = queue.shift()!;
    active++;
    runJob(id, runner).finally(() => {
      active--;
      pump();
    });
  }
}

async function runJob(id: string, runner: JobRunner): Promise<void> {
  const update: JobUpdate = (patch) => {
    const job = jobs.get(id);
    if (job) Object.assign(job, patch);
  };
  try {
    const result = await runner(update);
    update({ stage: "done", label: "Selesai", progress: 1 });
    const job = jobs.get(id);
    if (job) job.result = result;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    update({ stage: "error", label: "Gagal" });
    const job = jobs.get(id);
    if (job) job.error = message;
    console.error(`[job ${id}]`, message);
  }
}

/** Periodic cleanup so finished jobs don't leak memory (keep ~30 min). */
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [id, job] of jobs) {
    if ((job.stage === "done" || job.stage === "error") && job.createdAt < cutoff) jobs.delete(id);
  }
}, 5 * 60 * 1000).unref();
