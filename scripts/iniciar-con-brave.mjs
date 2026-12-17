/**
 * `npm start`: levanta `ng serve` y, cuando el servidor está listo, abre la página en Brave.
 *
 * Lee la dirección real que imprime Angular (sirve si el puerto 4200 está ocupado y se usa otro).
 * Los argumentos extra pasan a `ng serve`, por ejemplo: `npm start -- --port 4300`.
 * Si Brave no está instalado, abre el navegador predeterminado.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const ng = require.resolve('@angular/cli/bin/ng.js');

const servidor = spawn(process.execPath, [ng, 'serve', ...process.argv.slice(2)], {
  stdio: ['inherit', 'pipe', 'inherit'],
  env: { ...process.env, FORCE_COLOR: '1' },
});

// Quita los códigos de color para poder leer la URL.
const sinColores = (texto) => texto.replace(/\x1b\[[0-9;]*m/g, '');
let abierto = false;

servidor.stdout.on('data', (trozo) => {
  process.stdout.write(trozo);
  if (abierto) return;
  const url = sinColores(trozo.toString()).match(/Local:\s+(https?:\/\/\S+)/)?.[1];
  if (url) {
    abierto = true;
    abrirEnBrave(url);
  }
});

servidor.on('exit', (codigo) => process.exit(codigo ?? 0));
for (const senal of ['SIGINT', 'SIGTERM']) {
  process.on(senal, () => servidor.kill(senal));
}

function rutaDeBrave() {
  const candidatas =
    process.platform === 'win32'
      ? [
          join(process.env.LOCALAPPDATA ?? '', 'BraveSoftware/Brave-Browser/Application/brave.exe'),
          join(process.env.PROGRAMFILES ?? '', 'BraveSoftware/Brave-Browser/Application/brave.exe'),
          join(
            process.env['PROGRAMFILES(X86)'] ?? '',
            'BraveSoftware/Brave-Browser/Application/brave.exe',
          ),
        ]
      : process.platform === 'darwin'
        ? ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser']
        : ['/usr/bin/brave-browser', '/usr/bin/brave'];
  return candidatas.find((ruta) => existsSync(ruta));
}

function abrirEnBrave(url) {
  const brave = rutaDeBrave();
  if (brave) {
    lanzar(brave, [url]);
    return;
  }
  console.warn(`\nNo encontré Brave; abro ${url} en el navegador predeterminado.`);
  const abrir =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
  lanzar(abrir[0], abrir[1]);
}

// Abre el navegador sin atarlo a la terminal: si se cierra `npm start`, la pestaña sigue abierta.
function lanzar(programa, argumentos) {
  const hijo = spawn(programa, argumentos, { detached: true, stdio: 'ignore' });
  hijo.on('error', () =>
    console.warn(`\nNo pude abrir el navegador. Entra a mano a ${argumentos.at(-1)}`),
  );
  hijo.unref();
}
