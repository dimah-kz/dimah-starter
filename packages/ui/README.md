# @repo/ui

Shared [shadcn/ui](https://ui.shadcn.com/) primitives (Base UI under the hood), [ReUI](https://reui.io) components under `components/reui/`, first-party Dimah components under `components/dimah/`, and global styles for every app.

**Do not hand-edit** generated shadcn/ReUI components for durable changes: the next sync overwrites them. Use a patch (below). Dimah files are authored here — edit them in place.

## Syncing components

```bash
pnpm ui:sync          # every registry, from the repository root
pnpm ui:sync reui     # one registry: shadcn or reui
```

[`scripts/sync.config.mjs`](scripts/sync.config.mjs) lists what the sync pulls. For each registry it runs `shadcn add … --overwrite` with the shadcn CLI this package pins (bump it like any dependency), then:

1. **Dependencies.** The CLI installs whatever an item pins (`recharts@3.8.0`), even when we use a newer version. The sync adds new packages and leaves every dependency we already list as it was, with a warning when the registry asks for another version. Upgrade those with `pnpm update`, like any dependency. With nothing new, `package.json` and `pnpm-lock.yaml` stay byte for byte as they were.
2. **Formatting.** Prettier runs on `packages/ui`.
3. **Patches.** Applied last (see below).

Review what changed with `git diff`.

- **shadcn/ui** pulls every item of the `base-mira` style, so new primitives arrive on their own.
- **ReUI** pulls the items listed in the config. To add one, list its name there and run `pnpm ui:sync reui`. A test fails when `src/components/reui/` and the list disagree.
- **Another registry** needs its URL under `registries` in `components.json`, then an entry in the config.

## Patches

Prefer props, CSS variables in `globals.css`, or a wrapper in `components/dimah/`. A patch is for what those cannot reach, such as an upstream bug you fix before upstream does.

A durable change to a generated file (anything under `src/` except `components/dimah/`) is an entry in `patches` in the config:

```js
{
  id: "sidebar-width",
  file: "src/components/sidebar.tsx",
  find: 'const SIDEBAR_WIDTH = "16rem"',
  replace: 'const SIDEBAR_WIDTH = "18rem"',
}
```

`find` is matched against the formatted file and must appear exactly once; write both strings as Prettier formats them. A file that contains `replace` counts as patched. When upstream changes the code around a patch, the sync stops and names it, instead of dropping the change in silence. The list is empty today.

## Using the components

Import from `@repo/ui/components/…` (also `components/reui/…` and `components/dimah/…`), `@repo/ui/hooks/…`, `@repo/ui/lib/…`, or `@repo/ui/globals.css`. `globals.css` scans `apps/**` and this package for Tailwind classes; a package that starts rendering classes needs its own `@source` line there. App-specific chrome and feature UI stay in each app, not here.
