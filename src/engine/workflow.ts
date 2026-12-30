import { run } from './client'
import type { OptionValues } from './types'

/** Plain data, so a workflow can be saved, shared and loaded as JSON. */
export interface Step {
  tool: string
  options: OptionValues
}

export interface WorkflowResult {
  output: File[]
  /** Files that dropped out, with the step (from 0) and the reason. The others carry on. */
  failed: { input: File[]; step: number; error: string }[]
}

export interface WorkflowOptions {
  signal?: AbortSignal
  /** done and total count the jobs inside this step. */
  onStep?: (step: number, done: number, total: number) => void
}

/** Runs tools one after another, passing the results of each to the next. */
export async function runWorkflow(steps: Step[], files: File[], { signal, onStep }: WorkflowOptions = {}): Promise<WorkflowResult> {
  const failed: WorkflowResult['failed'] = []
  let current = files
  for (const [step, { tool, options }] of steps.entries()) {
    if (!current.length) break
    onStep?.(step, 0, current.length)
    const results = await run(tool, current, options, { signal, onResult: (_, done, total) => onStep?.(step, done, total) })
    for (const { input, error } of results) if (error) failed.push({ input, step, error })
    current = results.flatMap((r) => r.output.map((f) => new File([f.bytes], f.name)))
  }
  return { output: current, failed }
}
