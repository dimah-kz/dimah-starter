import fs from "node:fs"
import path from "node:path"

/**
 * A lasting change to a generated file. `find` is matched against the
 * formatted file and must appear exactly once; `replace` takes its place.
 * A file that contains `replace` is already patched.
 * @typedef {{ id: string; file: string; find: string; replace: string }} Patch
 */

/**
 * @param {string} source
 * @param {Patch} patch
 * @returns {string | null} the patched source, or null if already patched
 */
export function applyPatch(source, patch) {
  if (source.includes(patch.replace)) return null
  const matches = source.split(patch.find).length - 1
  if (matches !== 1) {
    const reason =
      matches === 0
        ? "is not in the file: upstream changed this code, or `replace` is not written as Prettier formats it"
        : `appears ${matches} times: make it longer`
    throw new Error(`patch "${patch.id}" (${patch.file}): \`find\` ${reason}.`)
  }
  // A replacer function keeps `$&` and the like in `replace` literal.
  return source.replace(patch.find, () => patch.replace)
}

/**
 * Applies `patches` in order to files under `root`.
 * @param {string} root
 * @param {Patch[]} patches
 * @returns {Patch[]} the patches that changed their file
 */
export function applyPatches(root, patches) {
  /** @type {Patch[]} */
  const applied = []
  for (const patch of patches) {
    const file = path.join(root, patch.file)
    const patched = applyPatch(fs.readFileSync(file, "utf8"), patch)
    if (patched === null) continue
    fs.writeFileSync(file, patched)
    applied.push(patch)
  }
  return applied
}
