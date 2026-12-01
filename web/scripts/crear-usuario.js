'use strict';
/* Crea o actualiza un usuario de la Redacción.  Uso:  npm run crear-usuario -- nombre */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const auth = require('../src/auth');

const nombre = (process.argv[2] || '').trim();
if (!/^[\w.\-áéíóúñ]{3,40}$/i.test(nombre)) {
  console.log('Uso: npm run crear-usuario -- nombre   (entre 3 y 40 letras o números)');
  process.exit(1);
}
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question(`Contraseña para ${nombre} (mínimo 10 caracteres): `, clave => {
  rl.close();
  if (!clave || clave.length < 10) { console.log('La contraseña tiene que tener al menos 10 caracteres.'); process.exit(1); }
  const lista = auth.leerUsuarios().filter(u => u.usuario.toLowerCase() !== nombre.toLowerCase());
  lista.push({ usuario: nombre, ...auth.hashClave(clave), creado: new Date().toISOString() });
  fs.mkdirSync(path.dirname(auth.ARCH_USUARIOS), { recursive: true });
  fs.writeFileSync(auth.ARCH_USUARIOS, JSON.stringify(lista, null, 1));
  console.log(`Listo: ${nombre} ya puede entrar a /redaccion`);
});
