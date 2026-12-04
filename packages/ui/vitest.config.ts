import { nodeConfig } from "@repo/vitest-config"
import { mergeConfig } from "vitest/config"

// The `ui:sync` scripts are plain Node ESM, and so are their tests.
export default mergeConfig(nodeConfig(), {
  test: { include: ["scripts/**/*.test.mjs"] },
})
