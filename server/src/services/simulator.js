import { spawn } from 'node:child_process'
import path from 'node:path'
import { config, ROOT } from '../config.js'
import * as runs from '../models/runs.js'

/** Starts a worker script, writes the parameters to stdin as JSON and reads the JSON result from stdout. */
export function runWorker(script, params, timeout = config.runTimeoutMs) {
  return new Promise((resolve, reject) => {
    // no shell and no user input in the arguments, so there is nothing to inject into
    const child = spawn(config.python, [path.join(ROOT, 'worker', script)], { timeout })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => (stdout += chunk))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.on('error', reject) // Python was not found
    child.stdin.on('error', () => {}) // Python exited early; 'close' reports the reason
    child.on('close', (code, signal) => {
      if (signal) return reject(new Error('The simulation took too long and was stopped'))
      if (code !== 0) return reject(new Error(`Simulation failed: ${stderr.trim().split('\n').at(-1)}`))
      try {
        resolve(JSON.parse(stdout))
      } catch {
        reject(new Error('The simulation returned an invalid result'))
      }
    })
    child.stdin.end(JSON.stringify(params))
  })
}

// Runs are executed one at a time: each new run waits for the promise of the previous one.
let last = Promise.resolve()

export function enqueue(runId, params) {
  last = last.then(() => executeRun(runId, params)).catch((err) => console.error(`Run ${runId}:`, err))
}

async function executeRun(runId, params) {
  if (!(await runs.markRunning(runId))) return
  try {
    await runs.markDone(runId, await runWorker('simulate.py', params))
  } catch (err) {
    console.error(`Run ${runId}:`, err.message)
    await runs.markFailed(runId, err.message)
  }
}
