// @ts-check
import child_process from 'child_process'
import electron from 'electron'
import esbuild from 'esbuild'

const isDev = !process.argv.includes('--prod')

const electronRunner = (() => {
  /** @type {child_process.ChildProcess | null} */
  let handle = null
  return {
    restart () {
      console.info('Restarting Electron process.')

      if (handle) {
        handle.removeAllListeners('exit')
        handle.kill()
      }
      const args = ['.']
      if (process.platform === 'linux') {
        args.unshift('--ozone-platform', 'x11')
      }
      handle = child_process.spawn(String(electron), args, {
        stdio: 'inherit'
      })
      // [ext] Saiu pelo app (Sair), não por um reinício do watch: encerra o modo dev
      // inteiro, em vez de deixar o watch rodando sem janela.
      handle.on('exit', () => {
        console.info('Electron fechou. Encerrando o modo dev.')
        process.exit(0)
      })
    }
  }
})()

const visionBuild = await esbuild.build({
  entryPoints: ['src/vision/link-worker.ts'],
  bundle: true,
  platform: 'node',
  outfile: 'dist/vision.js'
})

// [ext] processo do motor do PoB; o koffi traz um .node e fica fora do pacote
await esbuild.build({
  entryPoints: ['src/ext/pob-engine/worker.ts'],
  bundle: true,
  platform: 'node',
  external: ['koffi'],
  outfile: 'dist/pob-engine.js'
})

const mainContext = await esbuild.context({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: !isDev,
  platform: 'node',
  external: ['electron', 'original-fs', 'uiohook-napi', 'electron-overlay-window', 'koffi'],
  outfile: 'dist/main.js',
  define: {
    'process.env.STATIC': (isDev) ? '"../build/icons"' : '"."',
    'process.env.VITE_DEV_SERVER_URL': (isDev) ? '"http://localhost:5199"' : 'null'
  },
  plugins: (isDev) ? [{
    name: 'electron-runner',
    setup (build) {
      build.onEnd((result) => {
        if (!result.errors.length) electronRunner.restart()
      })
    }
  }] : []
})

if (isDev) {
  await mainContext.watch()
} else {
  await mainContext.rebuild()
  mainContext.dispose()
}
