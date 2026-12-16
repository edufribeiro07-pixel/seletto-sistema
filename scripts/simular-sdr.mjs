// Conversa com a Selena no terminal, sem WhatsApp e sem banco. Precisa de ANTHROPIC_API_KEY (ou `ant auth login`).
//   node scripts/simular-sdr.mjs                       -> você digita como se fosse o cliente
//   node scripts/simular-sdr.mjs --perfil "Deus é fiel" -> simula um nome de perfil
//   node scripts/simular-sdr.mjs --replay conversa.txt   -> reenvia as falas do cliente de uma conversa exportada do WhatsApp
import readline from 'node:readline/promises';
import fs from 'node:fs';
import { responder, novaConversa } from '../lib/agente/agente.js';
import { resumoFicha } from '../lib/agente/ficha.js';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
let conversa = novaConversa({ telefone: '5571900000000', perfil: arg('--perfil') ?? 'Cliente Teste', anuncio: arg('--anuncio') ?? 'Olá, temos planos empresariais Amil a partir de 2 vidas.' });
const ganchos = { aoPassar: (c, i) => console.log(`\n  [AVISO AO EDUARDO · ${i.motivo}] ${i.nota}\n${resumoFicha(c.ficha, { perfil: c.perfil }).replace(/^/gm, '    ')}\n`) };

async function turno(texto) {
  const r = await responder({ conversa, conteudoCliente: [{ type: 'text', text: texto }], ganchos });
  conversa = r.conversa;
  for (const m of r.mensagens) console.log(`Selena: ${m}\n`);
}

const replay = arg('--replay');
if (replay) {
  // Pega só as falas do cliente (linhas "[data] ~Nome: texto") até a passagem para o Eduardo.
  const linhas = fs.readFileSync(replay, 'utf8').split('\n');
  const falas = [];
  for (const l of linhas) {
    if (/Eduardo ribeiro|Cadastro inicial conclu/i.test(l)) break;
    const m = l.match(/^‎?\[[^\]]+\] ~[^:]+: (.*)$/);
    if (m && !/serviço seguro da Meta|iniciada em um anúncio/.test(m[1]) && m[1].trim()) falas.push(m[1].replace(/‎/g, '').trim());
  }
  for (const f of falas) { console.log(`Cliente: ${f}`); await turno(f); if (conversa.status !== 'coletando') break; }
  console.log(`Status final: ${conversa.status}\n${resumoFicha(conversa.ficha, { perfil: conversa.perfil })}`);
} else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('Digite como cliente. Ctrl+C para sair.\n');
  for (;;) {
    const t = await rl.question('Você: ');
    if (t.trim()) await turno(t.trim());
    if (conversa.status !== 'coletando') console.log(`  [status: ${conversa.status}]`);
  }
}
