// Verifica páginas públicas e preservação do design sem preencher senhas/dados pessoais.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.MATE_KIDS_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.MATE_KIDS_BROWSER_URL || 'http://127.0.0.1:3334';
const destino = process.env.MATE_KIDS_VISUAL_DIR || '/tmp/mate-kids-visual';
(async () => {
  fs.mkdirSync(destino, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [390, 1366]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
      const page = await context.newPage();
      for (const [nome, rota] of [['home', '/'], ['login', '/login'], ['cadastro', '/cadastro']]) {
        await page.goto(base + rota); await page.locator('img:visible').first().waitFor();
        await page.locator('img').evaluateAll(async imgs => Promise.all(imgs.map(img => img.decode())));
        const imgs = await page.locator('img').evaluateAll(imgs => imgs.map(img => ({ src: img.getAttribute('src'), width: img.naturalWidth, height: img.naturalHeight })));
        assert(imgs.every(img => img.width > 0 && img.height > 0));
        assert(imgs.some(img => img.src === '/logo-mate-kids-completa.png'));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Overflow ${nome} ${width}`);
        if (nome === 'cadastro') {
          assert.equal(await page.locator('.decoracao').count(), 4); assert.equal(await page.locator('.estrela').count(), 2);
          assert.equal(await page.locator('input[type=email]').count(), 0);
          await page.getByLabel('Usuário', { exact: true }).fill('aluno.teste');
          assert(await page.getByLabel('Usuário', { exact: true }).evaluate(input => input.checkValidity()));
          assert.equal(await page.locator('.opcoes-role label').count(), 2);
          // Decorações originais não devem impedir clique nem seleção de perfil.
          await page.locator('.opcoes-role label').filter({ hasText: 'Professor' }).click();
          assert(await page.locator('input[type=radio]').nth(1).isChecked());
          await page.locator('.opcoes-role label').filter({ hasText: 'Aluno' }).click();
          await page.getByLabel('Usuário', { exact: true }).clear();
        }
        if (nome === 'login') {
          assert.equal(await page.getByText('Que bom ter você de volta!', { exact: false }).isVisible(), width > 600);
          assert.equal(await page.locator('input[type=email]').count(), 0);
        }
        await page.screenshot({ path: path.join(destino, `${nome}-${width}.png`), fullPage: true });
        // Miniatura de revisão apenas de telas públicas, sem informações de contas.
        const jpg = await page.screenshot({ type: 'jpeg', quality: 40, fullPage: true });
        console.log('VISUAL_REVIEW:' + nome + ':' + width + ':' + jpg.toString('base64'));
      }
      const icon = await page.request.get(base + '/logo-mate-kids-icone.png');
      assert.equal(icon.status(), 200); assert(icon.headers()['content-type'].includes('image/png'));
      const data = await icon.body(); assert.equal(data.readUInt32BE(16), 512); assert.equal(data.readUInt32BE(20), 512);
      await context.close();
    }
    console.log('Visual personalizado: Home/Login/Cadastro, logos, perfis, decorações, ausência de overflow e telas 390/1366: APROVADOS');
  } finally { await browser.close(); }
})().catch(erro => { console.error(erro); process.exit(1); });
