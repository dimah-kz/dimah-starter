/**
 * `pnpm ui:sync [registry...]` refreshes the generated shadcn/ui and ReUI
 * components in `packages/ui`. Review the result with `git diff`.
 *
 * 1. `shadcn add … --overwrite` for each registry in sync.config.mjs, with
 *    the shadcn CLI this package pins.
 * 2. Dependencies: the CLI installs whatever an item pins, which can be older
 *    than ours (`recharts@3.8.0`). New packages are added; a dependency we
 *    already list keeps its spec.
 * 3. Prettier, then the patches, then Prettier on the patched files.
 */
import { spawnSync } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { cancel, intro, log, outro } from "@clack/prompts"

import { guardDependencies } from "./lib/dependencies.mjs"
import { applyPatches } from "./lib/patches.mjs"
import { patches, registries } from "./sync.config.mjs"

const uiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const repoRoot = path.resolve(uiRoot, "../..")

intro("ui:sync")
try {
  pull(selectRegistries(process.argv.slice(2)))
  prettier(["packages/ui"])

  const patched = applyPatches(uiRoot, patches)
  prettier([...new Set(patched.map((patch) => `packages/ui/${patch.file}`))])
  for (const patch of patched) log.success(`patched ${patch.id}`)

  outro("done · review the changes with git diff")
} catch (error) {
  log.error(error instanceof Error ? error.message : String(error))
  cancel("ui:sync failed")
  process.exitCode = 1
}

/**
 * The registries named on the command line, in config order; all of them
 * when none is named.
 * @param {string[]} ids
 */
function selectRegistries(ids) {
  const known = registries.map((registry) => registry.id)
  const unknown = ids.filter((id) => !known.includes(id))
  if (unknown.length > 0) {
    throw new Error(
      `Unknown registry ${unknown.join(", ")}. Choose from: ${known.join(", ")}.`
    )
  }
  return ids.length === 0
    ? registries
    : registries.filter((registry) => ids.includes(registry.id))
}

/** @param {typeof registries} selected */
function pull(selected) {
  const dependencies = guardDependencies(
    path.join(uiRoot, "package.json"),
    path.join(repoRoot, "pnpm-lock.yaml")
  )

  for (const registry of selected) {
    const items =
      registry.items === "all"
        ? ["--all"]
        : registry.items.map((name) =>
            registry.namespace ? `${registry.namespace}/${name}` : name
          )
    log.step(
      `${registry.id}: adding ${items[0] === "--all" ? "every item" : `${items.length} items`}…`
    )
    try {
      pnpm(["exec", "shadcn", "add", ...items, "--overwrite", "--yes"], uiRoot)
    } catch (error) {
      if (dependencies.restore() && error instanceof Error) {
        error.message +=
          "\npackage.json and pnpm-lock.yaml are restored; run pnpm install."
      }
      throw error
    }
  }

  const { added, kept, restored } = dependencies.settle()
  for (const { name, ours, registry } of kept) {
    log.warn(`kept ${name}@${ours} (registry asks ${registry})`)
  }
  if (added.length > 0) {
    pnpm(["add", ...added, "--prefer-offline"], uiRoot)
    log.success(`added ${added.join(", ")}`)
  } else if (restored) {
    // Put node_modules back in step with the restored lockfile.
    pnpm(["install", "--frozen-lockfile", "--prefer-offline"], repoRoot)
  }
}

/**
 * Prettier from the repository root, so its config and ignore file apply.
 * @param {string[]} files paths relative to the repository root
 */
function prettier(files) {
  if (files.length === 0) return
  pnpm(
    ["exec", "prettier", "--write", "--log-level", "warn", ...files],
    repoRoot
  )
}

/**
 * @param {string[]} args
 * @param {string} cwd
 */
function pnpm(args, cwd) {
  // Windows installs pnpm as a .cmd shim, which only a shell can start. One
  // quoted command string, not an args array, avoids Node's DEP0190 warning.
  const windows = process.platform === "win32"
  const result = spawnSync(
    windows ? ["pnpm", ...args].map(quoteArg).join(" ") : "pnpm",
    windows ? [] : args,
    {
      cwd,
      shell: windows,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    }
  )
  if (result.error) throw result.error
  if (result.status !== 0) {
    const output = `${result.stdout}${result.stderr}`.trimEnd().split(/\r?\n/)
    throw new Error(
      `pnpm ${args.slice(0, 2).join(" ")} failed (exit ${result.status})\n${output.slice(-40).join("\n")}`
    )
  }
}

/** @param {string} value */
function quoteArg(value) {
  return /[\s"&<>|^]/.test(value) ? `"${value.replace(/"/g, '\\"')}"` : value
}
