// Executado no CI contra backend real + PostgreSQL descartável + proxy Vite.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { chromium } = require(process.env.MATE_KIDS_PLAYWRIGHT_MODULE || 'playwright');
const { questoesFracoes } = require('../../backend/dist/prisma/fracoes.js');
const base = process.env.MATE_KIDS_BROWSER_URL || 'http://127.0.0.1:5173';
const senha = 'apenas-teste-123';
const largura = Number(process.env.MATE_KIDS_VIEWPORT_WIDTH || 390);
async function aguardarTexto(page, texto) {
  await page.getByText(texto, { exact: false }).first().waitFor({ state: 'visible' });
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const paginas = [];
    for (const [nome, perfil] of [['Professor navegador', 'PROFESSOR'], ['Aluno A navegador', 'ALUNO'], ['Aluno B navegador', 'ALUNO']]) {
      const context = await browser.newContext({ viewport: { width: largura, height: largura > 600 ? 900 : 844 } });
      const page = await context.newPage(); paginas.push(page);
      await page.goto(`${base}/cadastro`);
      await page.getByLabel('Nome completo', { exact: true }).fill(nome);
      const nomeUsuario = `teste_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
      await page.getByLabel('Usuário', { exact: true }).fill(nomeUsuario);
      await page.getByLabel('Senha', { exact: true }).fill(senha);
      if (perfil === 'PROFESSOR') await page.locator('.opcoes-role label').filter({ hasText: 'Professor' }).click();
      if (perfil === 'PROFESSOR') {
        // Reproduz HTML de modo controlado; não afirma ser a causa do Codespaces.
        await page.route('**/api/auth/cadastro', route => route.fulfill({ status: 502, contentType: 'text/html', body: '<!DOCTYPE html><html>Falha controlada</html>' }));
        await page.getByRole('button', { name: 'Criar conta →', exact: true }).click();
        await aguardarTexto(page, 'O serviço retornou uma resposta inesperada');
        assert(!(await page.locator('body').innerText()).includes('Unexpected token'));
        await page.unroute('**/api/auth/cadastro');
      }
      const respostaCadastro = page.waitForResponse(r => r.url().endsWith('/api/auth/cadastro') && r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Criar conta →', exact: true }).click();
      const cadastro = await respostaCadastro;
      assert.equal(cadastro.status(), 201); assert(cadastro.headers()['content-type'].includes('json'));
      await page.waitForURL('**/login');
      await page.getByPlaceholder('Digite seu usuário ou e-mail antigo').fill(nomeUsuario);
      await page.getByPlaceholder('Digite sua senha').fill(senha);
      await page.getByRole('button', { name: 'Entrar 🚀', exact: true }).click();
      await page.waitForURL(perfil === 'PROFESSOR' ? '**/professor' : '**/aluno');
    }
    const [prof, a, b] = paginas;
    await prof.goto(`${base}/professor/turmas`);
    await prof.getByLabel('Nome da turma').fill('Turma navegador');
    await prof.getByRole('button', { name: 'Criar turma', exact: true }).click();
    await prof.getByRole('link', { name: 'Ver turma →' }).click();
    const turmaId = await prof.locator('code').innerText();
    for (const page of [a, b]) {
      await page.goto(`${base}/aluno/turmas`);
      await page.getByLabel('Identificador da turma').fill(turmaId);
      await page.getByRole('button', { name: 'Entrar na turma', exact: true }).click();
      await aguardarTexto(page, 'Você entrou na turma Turma navegador!');
      await page.reload(); await aguardarTexto(page, 'Você está matriculado nesta turma.');
      await page.goto(`${base}/aluno?conteudo=Frações`);
      await page.getByPlaceholder('Digite sua resposta').waitFor({ state: 'visible' });
    }
    // A: ajuda real, retomada e acerto após a última dica.
    for (let i = 1; i <= 3; i++) {
      await a.getByPlaceholder('Digite sua resposta').fill('0');
      await a.getByPlaceholder('Digite sua resposta').press('Enter');
      await aguardarTexto(a, `Dica ${i}:`);
      assert.equal(await a.locator('.questao-explicacao').count(), 0);
      if (i === 1) { await a.reload(); await aguardarTexto(a, 'Dica 1:'); }
    }
    await a.getByPlaceholder('Digite sua resposta').fill('1/4');
    await a.getByRole('button', { name: 'Responder', exact: true }).click();
    await aguardarTexto(a, 'Resposta correta!'); await aguardarTexto(a, '5 XP!');
    // B: seis questões escolhidas pelo algoritmo real, sem alterar histórico.
    for (let i = 0; i < 6; i++) {
      await b.getByPlaceholder('Digite sua resposta').waitFor({ state: 'visible' });
      const info = await b.locator('.questao-info').innerText();
      assert(info.includes(i < 3 ? 'FACIL' : i < 5 ? 'MEDIO' : 'DIFICIL'));
      const enunciado = await b.locator('.questao-enunciado').innerText();
      const item = questoesFracoes.find(q => enunciado.startsWith(q.enunciado));
      assert(item); await b.getByPlaceholder('Digite sua resposta').fill(item.resposta);
      await b.getByRole('button', { name: 'Responder', exact: true }).click();
      await aguardarTexto(b, 'Resposta correta!');
      if (i < 5) await b.getByRole('button', { name: '➡️ Próxima questão' }).click();
    }
    await aguardarTexto(b, '100 XP'); await aguardarTexto(b, 'Nível 2');
    await b.goto(`${base}/progresso`); await aguardarTexto(b, 'Frações');
    // A continua em questões fáceis; outra requisição encerra a resolução aberta.
    const aberturaPromise = a.waitForResponse(r => /\/api\/questoes\/[^/]+\/resolucoes$/.test(r.url()) && r.request().method() === 'POST');
    await a.getByRole('button', { name: '➡️ Próxima questão' }).click();
    const abertura = await (await aberturaPromise).json();
    await a.getByPlaceholder('Digite sua resposta').waitFor({ state: 'visible' });
    assert((await a.locator('.questao-info').innerText()).includes('FACIL'));
    const enunciadoA = await a.locator('.questao-enunciado').innerText();
    const itemA = questoesFracoes.find(q => enunciadoA.startsWith(q.enunciado));
    assert(itemA);
    const token = await a.evaluate(() => localStorage.getItem('@plataforma:token'));
    const final = await a.request.post(`${base}/api/resolucoes/${abertura.id}/responder`, { headers: { Authorization: `Bearer ${token}` }, data: { resposta: itemA.resposta, requisicaoId: randomUUID() } });
    assert.equal(final.status(), 200);
    await a.getByPlaceholder('Digite sua resposta').fill('0');
    await a.getByRole('button', { name: 'Responder', exact: true }).click();
    await aguardarTexto(a, 'Resposta correta!');
    assert.equal(await a.getByPlaceholder('Digite sua resposta').count(), 0);
    await prof.reload(); await aguardarTexto(prof, 'Aluno A navegador'); await aguardarTexto(prof, 'Aluno B navegador');
    console.log('Navegador real: cadastro/login dos dois perfis, HTML controlado, matrícula persistida, dicas/retomada, adaptação FACIL→MEDIO→DIFICIL, XP/nível, progresso, professor e recuperação 409: APROVADOS');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
