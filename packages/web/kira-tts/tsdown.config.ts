import { defineConfig } from 'tsdown'

/** Prebuilt pure-ESM plugin: ships src/index.js and src/client.js directly without bundling. */
export default defineConfig({ entry: '' })
