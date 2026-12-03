import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendDir = dirname(fileURLToPath(import.meta.url))
const outputDir = resolve(frontendDir, '../backend/static')

await rm(outputDir, { recursive: true, force: true })
await mkdir(outputDir, { recursive: true })
await cp(resolve(frontendDir, 'src'), resolve(outputDir, 'src'), { recursive: true })
await cp(resolve(frontendDir, 'public/favicon.svg'), resolve(outputDir, 'favicon.svg'))
await writeFile(resolve(outputDir, 'index.html'), await readFile(resolve(frontendDir, 'index.html')))

process.stdout.write(`Frontend copied to ${outputDir}\n`)
