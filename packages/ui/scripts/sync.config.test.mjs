import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

import { registries } from "./sync.config.mjs"

const uiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

describe("sync.config.mjs", () => {
  it("names only registries that components.json knows", () => {
    const componentsJson = JSON.parse(
      fs.readFileSync(path.join(uiRoot, "components.json"), "utf8")
    )
    for (const { namespace } of registries) {
      if (namespace)
        expect(componentsJson.registries).toHaveProperty([namespace])
    }
  })

  // A ReUI component added with `shadcn add @reui/<name>` but not listed in
  // the config would silently stop updating.
  it("lists exactly the installed ReUI components", () => {
    const reui = registries.find((registry) => registry.id === "reui")
    const installed = fs
      .readdirSync(path.join(uiRoot, "src/components/reui"))
      .map((entry) => path.parse(entry).name)
      .sort()
    expect(reui?.items).toEqual(installed)
  })
})
