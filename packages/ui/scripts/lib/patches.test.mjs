import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import { applyPatch, applyPatches } from "./patches.mjs"

/** @param {Partial<import("./patches.mjs").Patch>} [overrides] */
function patchOf(overrides) {
  return {
    id: "width",
    file: "sidebar.tsx",
    find: 'const WIDTH = "16rem"',
    replace: 'const WIDTH = "18rem"',
    ...overrides,
  }
}

describe("applyPatch", () => {
  it("replaces the one match", () => {
    expect(applyPatch('a\nconst WIDTH = "16rem"\nb\n', patchOf())).toBe(
      'a\nconst WIDTH = "18rem"\nb\n'
    )
  })

  it("returns null for a patched file", () => {
    expect(applyPatch('const WIDTH = "18rem"\n', patchOf())).toBeNull()
  })

  it("sees a patch that extends its own match as applied", () => {
    const patch = patchOf({ find: "p-0", replace: "p-0 md:p-2" })
    const once = applyPatch('"p-0"', patch)
    expect(once).toBe('"p-0 md:p-2"')
    expect(applyPatch(once ?? "", patch)).toBeNull()
  })

  it("stops, naming the patch, when upstream changed the code", () => {
    expect(() => applyPatch('const WIDTH = "20rem"\n', patchOf())).toThrow(
      'patch "width" (sidebar.tsx): `find` is not in the file'
    )
  })

  it("stops when the match is ambiguous", () => {
    const source = 'const WIDTH = "16rem"\nconst WIDTH = "16rem"\n'
    expect(() => applyPatch(source, patchOf())).toThrow("appears 2 times")
  })

  it("keeps $ patterns in the replacement literal", () => {
    expect(applyPatch("a", patchOf({ find: "a", replace: "$&$1" }))).toBe(
      "$&$1"
    )
  })
})

describe("applyPatches", () => {
  /** @type {string} */
  let root
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }))

  it("writes the patched files and returns the patches it applied", () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "ui-sync-patches-"))
    const file = path.join(root, "sidebar.tsx")
    fs.writeFileSync(file, 'const WIDTH = "16rem"\nconst ICON = "4rem"\n')
    const icon = patchOf({
      id: "icon",
      find: 'const ICON = "3rem"',
      replace: 'const ICON = "4rem"',
    })

    expect(applyPatches(root, [patchOf(), icon]).map((p) => p.id)).toEqual([
      "width",
    ])
    expect(fs.readFileSync(file, "utf8")).toBe(
      'const WIDTH = "18rem"\nconst ICON = "4rem"\n'
    )
  })
})
