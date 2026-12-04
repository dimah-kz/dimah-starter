import fs from "node:fs"

const sections = ["dependencies", "devDependencies", "optionalDependencies"]

/**
 * Every dependency a `package.json` lists, name → spec.
 * @param {string} json
 * @returns {Map<string, string>}
 */
export function readDependencies(json) {
  /** @type {Record<string, Record<string, string> | undefined>} */
  const manifest = JSON.parse(json)
  return new Map(
    sections.flatMap((section) => Object.entries(manifest[section] ?? {}))
  )
}

/**
 * Sorts the dependency changes the shadcn CLI made. A new package is added
 * (as `name@spec`); a dependency we already list keeps our spec, and the one
 * the registry asked for is reported.
 * @param {Map<string, string>} before
 * @param {Map<string, string>} after
 */
export function planDependencies(before, after) {
  /** @type {string[]} */
  const added = []
  /** @type {{ name: string; ours: string; registry: string }[]} */
  const kept = []
  for (const [name, spec] of after) {
    const ours = before.get(name)
    if (ours === undefined) added.push(`${name}@${spec}`)
    else if (ours !== spec) kept.push({ name, ours, registry: spec })
  }
  return { added, kept }
}

/**
 * Saves `package.json` and the lockfile before the shadcn CLI runs, so its
 * dependency changes can be undone.
 * @param {string} manifestPath
 * @param {string} lockfilePath
 */
export function guardDependencies(manifestPath, lockfilePath) {
  const manifest = fs.readFileSync(manifestPath, "utf8")
  const saved = [
    { file: manifestPath, content: manifest },
    { file: lockfilePath, content: fs.readFileSync(lockfilePath, "utf8") },
  ]

  /** Writes both files back as they were. Returns whether either had changed. */
  function restore() {
    let changed = false
    for (const { file, content } of saved) {
      if (fs.readFileSync(file, "utf8") === content) continue
      fs.writeFileSync(file, content)
      changed = true
    }
    return changed
  }

  return {
    restore,
    /** Restores both files and returns the new packages to add back. */
    settle() {
      const after = readDependencies(fs.readFileSync(manifestPath, "utf8"))
      const plan = planDependencies(readDependencies(manifest), after)
      return { ...plan, restored: restore() }
    },
  }
}
