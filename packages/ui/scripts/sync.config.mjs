/**
 * What `pnpm ui:sync` pulls into `packages/ui`, and the local changes it keeps.
 */

/**
 * One `shadcn add … --overwrite` run per registry, in this order.
 * `items: "all"` adds every item of the default registry, new ones included.
 * A namespaced registry needs its URL under `registries` in `components.json`.
 * To add a ReUI component, list its name here and run `pnpm ui:sync reui`.
 *
 * @type {{ id: string; namespace?: string; items: "all" | string[] }[]}
 */
export const registries = [
  { id: "shadcn", items: "all" },
  {
    id: "reui",
    namespace: "@reui",
    items: ["badge", "icon-stack", "icon-tile", "stepper", "timeline"],
  },
]

/**
 * Lasting changes to generated files (under `src/`, except
 * `src/components/dimah/`), applied after each sync. Write `find` and
 * `replace` as Prettier formats them; `find` must match exactly once.
 * Example: packages/ui/README.md.
 *
 * @type {import("./lib/patches.mjs").Patch[]}
 */
export const patches = []
