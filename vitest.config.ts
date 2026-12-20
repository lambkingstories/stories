import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [
    vue({
      // Absolute `src="/images/…"` paths are `public/` assets that Vite
      // serves verbatim. The dev/build config resolves them through the
      // public dir; here there is none, so leave them untransformed instead
      // of failing to resolve `file:///images/…` while mounting a component.
      template: { transformAssetUrls: { includeAbsolute: false } }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    },
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // the first mount of a big screen compiles it; on a busy machine that can take longer than 5 s
    testTimeout: 20000,
    // the tests do not depend on a local `.env.local` (the Noah journey is only shown there, see data/adventures/index.ts)
    env: { VITE_SHOW_NOAH: 'false', VITE_SHOW_ADAM: 'false', VITE_SHOW_BABEL: 'false', VITE_SHOW_ABRAHAM: 'false', VITE_SHOW_JAKOB: 'false', VITE_SHOW_JOSUA: 'false', VITE_SHOW_GIDEON: 'false', VITE_SHOW_MOSE: 'false', VITE_SHOW_JONA: 'false', VITE_SHOW_DANIEL: 'false', VITE_SHOW_ELIA: 'false', VITE_SHOW_RUT: 'false', VITE_SHOW_SAMUEL: 'false', VITE_SHOW_DAVID: 'false', VITE_SHOW_SALOMO: 'false', VITE_SHOW_ELISA: 'false', VITE_SHOW_ESTER: 'false', VITE_SHOW_NEHEMIA: 'false', VITE_SHOW_PROPHETEN: 'false', VITE_SHOW_WEIHNACHTEN: 'false', VITE_SHOW_TAUFE: 'false', VITE_SHOW_FREUNDE: 'false', VITE_SHOW_WUESTE: 'false', VITE_SHOW_WUNDER: 'false', VITE_SHOW_HEILUNG: 'false', VITE_SHOW_GLEICHNISSE: 'false', VITE_SHOW_ZACHAEUS: 'false', VITE_SHOW_LETZTEWOCHE: 'false', VITE_SHOW_OSTERN: 'false', VITE_SHOW_PFINGSTEN: 'false', VITE_SHOW_PAULUS: 'false', VITE_SHOW_PAULUSROM: 'false', VITE_SHOW_OFFENBARUNG: 'false', VITE_SHOW_SOHN: 'false', VITE_SHOW_ICHBIN: 'false', VITE_SHOW_BERGPREDIGT: 'false', VITE_SHOW_SIMSON: 'false', VITE_SHOW_JOHANNES: 'false', VITE_SHOW_HISKIA: 'false', VITE_SHOW_JOSIA: 'false', VITE_SHOW_HEIMKEHR: 'false', VITE_SHOW_HIOB: 'false' }
  }
})