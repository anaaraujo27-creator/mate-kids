// Impede incorporar credenciais de backend ao frontend público.
const { readdirSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const raiz = resolve(__dirname, '../frontend/dist');
const segredos = ['JWT_SECRET', 'DATABASE_URL'].map(k => process.env[k]).filter(v => v && v.length >= 12);
function verificar(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const p = resolve(dir, item.name);
    if (item.isDirectory()) verificar(p);
    else if (/\.(js|css|html|json|map)$/.test(item.name)) {
      const texto = readFileSync(p, 'utf8');
      if (segredos.some(v => texto.includes(v)) || /postgres(?:ql)?:\/\//i.test(texto)) {
        console.error('Build rejeitado: possível segredo no frontend. Valores omitidos.'); process.exit(1);
      }
    }
  }
}
verificar(raiz);
console.log('Frontend compilado: verificação de credenciais aprovada.');
