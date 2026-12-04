import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import {
  guardDependencies,
  planDependencies,
  readDependencies,
} from "./dependencies.mjs"

/** @param {Record<string, unknown>} manifest */
const read = (manifest) => readDependencies(JSON.stringify(manifest))

describe("readDependencies", () => {
  it("reads every section", () => {
    expect(
      read({
        dependencies: { recharts: "3.11.3" },
        devDependencies: { tailwindcss: "catalog:" },
        optionalDependencies: { fsevents: "^2.3.3" },
        scripts: { test: "vitest" },
      })
    ).toEqual(
      new Map([
        ["recharts", "3.11.3"],
        ["tailwindcss", "catalog:"],
        ["fsevents", "^2.3.3"],
      ])
    )
  })
})

describe("planDependencies", () => {
  const before = read({
    dependencies: { recharts: "3.11.3", cn: "catalog:" },
    devDependencies: { tailwindcss: "^4.0.0" },
  })

  it("adds new packages and keeps every spec we already list", () => {
    const after = read({
      dependencies: {
        recharts: "3.8.0",
        cn: "^0.2.4",
        "@shadcn/react": "^0.3.1",
        tailwindcss: "^4.0.0",
      },
    })
    expect(planDependencies(before, after)).toEqual({
      added: ["@shadcn/react@^0.3.1"],
      kept: [
        { name: "recharts", ours: "3.11.3", registry: "3.8.0" },
        { name: "cn", ours: "catalog:", registry: "^0.2.4" },
      ],
    })
  })

  it("reports nothing when the CLI changed nothing", () => {
    expect(planDependencies(before, before)).toEqual({ added: [], kept: [] })
  })
})

describe("guardDependencies", () => {
  /** @type {string} */
  let dir
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

  function setup() {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "ui-sync-deps-"))
    const manifestPath = path.join(dir, "package.json")
    const lockfilePath = path.join(dir, "pnpm-lock.yaml")
    fs.writeFileSync(
      manifestPath,
      JSON.stringify({ dependencies: { recharts: "3.11.3" } }, null, 2)
    )
    fs.writeFileSync(lockfilePath, "recharts: 3.11.3\n")
    return { manifestPath, lockfilePath }
  }

  it("restores both files byte for byte and returns the new packages", () => {
    const { manifestPath, lockfilePath } = setup()
    const manifest = fs.readFileSync(manifestPath, "utf8")
    const guard = guardDependencies(manifestPath, lockfilePath)

    fs.writeFileSync(
      manifestPath,
      JSON.stringify({
        dependencies: { recharts: "3.8.0", "@shadcn/react": "^0.3.1" },
      })
    )
    fs.writeFileSync(lockfilePath, "recharts: 3.8.0\n")

    expect(guard.settle()).toEqual({
      added: ["@shadcn/react@^0.3.1"],
      kept: [{ name: "recharts", ours: "3.11.3", registry: "3.8.0" }],
      restored: true,
    })
    expect(fs.readFileSync(manifestPath, "utf8")).toBe(manifest)
    expect(fs.readFileSync(lockfilePath, "utf8")).toBe("recharts: 3.11.3\n")
  })

  it("restores nothing when the CLI changed nothing", () => {
    const { manifestPath, lockfilePath } = setup()
    expect(guardDependencies(manifestPath, lockfilePath).settle()).toEqual({
      added: [],
      kept: [],
      restored: false,
    })
  })
})
