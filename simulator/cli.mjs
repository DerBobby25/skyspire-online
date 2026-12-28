// Builds one of the simulation's entry points and runs it: node simulator/cli.mjs <main|search|chaos> [args].
import { spawn } from 'node:child_process';
import os from 'node:os';
import { build } from 'vite';

const [entry, ...args] = process.argv.slice(2);
await build({
  configFile: false,
  logLevel: 'error',
  build: { ssr: `simulator/${entry}.ts`, outDir: `simulator/out/build/${entry}`, emptyOutDir: true, target: 'node24', minify: false },
  ssr: { noExternal: true },
});
// A run keeps every core busy for minutes, so everything else on the machine goes first. Children inherit this.
os.setPriority(os.constants.priority.PRIORITY_LOW);
spawn(process.execPath, [`simulator/out/build/${entry}/${entry}.js`, ...args], { stdio: 'inherit' }).on('exit', (code) => process.exit(code ?? 1));
