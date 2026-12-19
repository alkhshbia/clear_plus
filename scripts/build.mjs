/* Copies the npm libraries to app/lib, bundles the DHIS2 header bar and creates the installable zip.
   Run: npm ci && npm run build (needs the "zip" command) */
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { build } from 'esbuild'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const manifest = JSON.parse(readFileSync('app/manifest.webapp', 'utf8'))
if (manifest.version !== version) throw new Error(`Version differs: package.json ${version}, manifest.webapp ${manifest.version}`)

rmSync('app/lib', { recursive: true, force: true })
mkdirSync('app/lib', { recursive: true })
for (const [from, to] of [
    ['jspdf/dist/jspdf.umd.min.js', 'jspdf.umd.min.js'],
    ['docx/dist/index.umd.cjs', 'docx.umd.js'],
    ['html2canvas/dist/html2canvas.min.js', 'html2canvas.min.js'],
]) copyFileSync(`node_modules/${from}`, `app/lib/${to}`)

await build({
    entryPoints: ['scripts/headerbar.jsx'], outfile: 'app/lib/headerbar.js', bundle: true, minify: true, format: 'iife', target: 'es2020',
    define: { 'process.env.NODE_ENV': '"production"', global: 'window' }, legalComments: 'eof', logLevel: 'warning',
})

mkdirSync('release', { recursive: true })
for (const f of readdirSync('release')) if (f.endsWith('.zip')) rmSync(`release/${f}`)
execFileSync('zip', ['-qrX', `../release/clearplus-app-${version}.zip`, '.'], { cwd: 'app' })
console.log(`release/clearplus-app-${version}.zip`)
