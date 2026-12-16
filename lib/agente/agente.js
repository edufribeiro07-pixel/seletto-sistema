// Núcleo do agente SDR: recebe as mensagens novas do cliente, conversa com o Claude
// usando as ferramentas da ficha e devolve as mensagens a enviar no WhatsApp.
// Não sabe nada de banco nem de WhatsApp: quem chama passa a conversa e os "ganchos".
import Anthropic from '@anthropic-ai/sdk';
import { PROMPT_SELENA, contextoDoTurno } from './prompt.js';
import { atualizarFicha, resumoFicha, faltando, FICHA_VAZIA } from './ficha.js';
import { consultarCnpj } from './cnpj.js';
import { nomeDoPerfil } from './nome.js';
import { descricaoAgora, emHorarioComercial } from './horario.js';

export const MODELO = process.env.SDR_MODELO || 'claude-opus-5-5';
const MAX_VOLTAS = 6;
export const ATENDIMENTO_FECHADO = ['passado', 'encerrado', 'humano'];

const CAMPOS = ['nome', 'cnpj', 'formacao', 'vidas', 'idades', 'plano_atual', 'hospitais', 'acomodacao', 'coparticipacao', 'confirmacao_resumo'];
const MAX_PEDIDOS = 2; // cada dado principal: a pergunta normal e uma última chance
export const vezesPerguntado = (perguntados = [], campo) => perguntados.filter((p) => p === campo).length;

export const FERRAMENTAS = [
  {
    name: 'salvar_ficha',
    description:
      'Grava na ficha do lead o que o cliente informou ou corrigiu nesta mensagem, e registra quais dados você acabou de pedir. Chame antes de responder sempre que houver dado novo ou pergunta nova. Envie só os campos que mudaram.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        nome: { type: 'string', description: 'Como o cliente quer ser chamado (primeiro nome).' },
        cnpj: { type: 'string', description: 'Só os números do CNPJ ou MEI.' },
        sem_cnpj: { type: 'boolean', description: 'true se o cliente disse que não tem CNPJ nem MEI.' },
        formacao: { type: 'string', description: 'Só para quem não tem CNPJ nem MEI: formação ou profissão do titular (ex.: "graduado em administração", "técnico em enfermagem", "estudante de direito", "professor").' },
        sem_formacao: { type: 'boolean', description: 'true se o cliente sem CNPJ disse que não tem graduação, curso técnico nem está estudando.' },
        nao_quis_cnpj: { type: 'boolean', description: 'true se o cliente preferiu não informar o CNPJ.' },
        vidas: { type: 'integer', description: 'Quantas pessoas entram no plano.' },
        idades: { type: 'array', items: { type: 'integer' }, description: 'Idade de cada pessoa, lista completa e atualizada. Bebê com menos de 1 ano = 0.' },
        plano_atual: { type: 'string', description: 'Operadora e plano que têm hoje, ou "nenhum".' },
        tempo_plano: { type: 'string', description: 'Só o tempo no plano atual, curto: "2 anos", "6 meses". Comentários vão em observacao.' },
        hospitais: { type: 'array', items: { type: 'string' }, description: 'Lista completa e atualizada de hospitais de preferência.' },
        acomodacao: { type: 'string', description: 'enfermaria, apartamento ou em dúvida.' },
        coparticipacao: { type: 'string', description: 'com, sem ou em dúvida.' },
        observacao: { type: 'string', description: 'Fato útil para o Eduardo: gestante, bebê nascendo, tratamento, motivo da troca, pressa, etc.' },
        perguntei: { type: 'array', items: { type: 'string', enum: CAMPOS }, description: 'Dados que você está pedindo na mensagem que vai mandar agora.' },
      },
    },
  },
  {
    name: 'consultar_cnpj',
    description: 'Confere o dígito do CNPJ e consulta a Receita: situação, data de abertura, se é MEI. Use sempre que o cliente mandar um CNPJ.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: { cnpj: { type: 'string' } },
      required: ['cnpj'],
    },
  },
  {
    name: 'passar_para_eduardo',
    description:
      'Passa o lead para o Eduardo (gerente comercial) e o avisa. Use quando o cliente confirmar o resumo, ou na hora quando o cliente desistir no meio ("não quero mais") ou em casos de irritação, pedido de humano, urgência, gestante, tratamento em curso, reclamação ou insistência em preço.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        motivo: { type: 'string', enum: ['ficha_confirmada', 'cliente_desistiu', 'cliente_pediu_pessoa', 'caso_sensivel', 'insistiu_em_preco', 'cliente_irritado', 'outro'] },
        nota: { type: 'string', description: 'Uma ou duas frases para o Eduardo: o que o cliente quer e o que observar.' },
      },
      required: ['motivo', 'nota'],
    },
  },
  {
    name: 'encerrar_conversa',
    description: 'Encerra sem passar para o Eduardo: mensagem fora do assunto, engano, propaganda ou cliente que disse que não quer plano.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: { motivo: { type: 'string', enum: ['fora_do_assunto', 'engano', 'sem_interesse', 'spam'] } },
      required: ['motivo'],
    },
  },
];

export function novaConversa({ telefone, perfil = null, anuncio = null }) {
  return { telefone, perfil, anuncio, ficha: { ...FICHA_VAZIA }, perguntados: [], status: 'coletando', historico: [] };
}

// Preço do Claude Opus 5.5 em dólar por milhão de tokens (entrada, gravação de cache de 5 min, leitura de cache, saída).
const PRECO = { entrada: 4, cache_gravado: 5, cache_lido: 0.2, saida: 20 };

// Soma o uso de tokens de uma chamada no total da conversa e recalcula o custo em dólar.
export function somarUso(uso = {}, u = {}) {
  const t = {
    chamadas: (uso.chamadas ?? 0) + 1,
    entrada: (uso.entrada ?? 0) + (u.input_tokens ?? 0),
    cache_gravado: (uso.cache_gravado ?? 0) + (u.cache_creation_input_tokens ?? 0),
    cache_lido: (uso.cache_lido ?? 0) + (u.cache_read_input_tokens ?? 0),
    saida: (uso.saida ?? 0) + (u.output_tokens ?? 0),
  };
  t.custo_usd = Number((Object.keys(PRECO).reduce((s, k) => s + t[k] * PRECO[k], 0) / 1e6).toFixed(4));
  return t;
}

const texto = (blocos) => blocos.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();

export function dividirMensagens(t) {
  return t
    .replace(/<br\s*\/?>/gi, '\n')
    .split(/\n\s*---\s*\n/)
    .map((m) => m.replace(/\n{3,}/g, '\n\n').trim())
    .filter(Boolean)
    .slice(0, 3);
}

// conteudoCliente: blocos de conteúdo do Claude (texto, imagem, documento) já montados a partir das mensagens novas.
// ganchos.aoPassar(conversa, {motivo, nota}) avisa o Eduardo e grava no sistema.
export async function responder({ conversa, conteudoCliente, client = new Anthropic(), ganchos = {}, agora = new Date(), consultar = consultarCnpj }) {
  const c = structuredClone(conversa);
  // Depois de passar para o Eduardo, encerrar ou o Eduardo assumir, a IA não fala mais nada.
  if (ATENDIMENTO_FECHADO.includes(c.status)) return { conversa: c, mensagens: [], eventos: [{ tipo: 'ia_inativa', status: c.status }] };
  c.ficha = { ...FICHA_VAZIA, ...c.ficha };
  const nomeSugerido = nomeDoPerfil(c.perfil);
  const historico = c.historico;
  historico.push({ role: 'user', content: conteudoCliente });
  historico.push({
    role: 'system',
    content: contextoDoTurno({
      agora: descricaoAgora(agora),
      perfil: c.perfil,
      nomeSugerido,
      anuncio: c.anuncio,
      resumo: resumoFicha(c.ficha, { perfil: c.perfil }),
      perguntados: c.perguntados,
      maxPedidos: MAX_PEDIDOS,
      faltam: faltando(c.ficha, { nomeConhecido: Boolean(nomeSugerido) }),
      passado: c.status === 'passado',
      cashback: Boolean(c.cashback_enviado_em),
    }),
  });

  const eventos = [];
  let resposta = '';
  for (let volta = 0; volta < MAX_VOLTAS; volta++) {
    const msg = await client.beta.messages.create({
      model: MODELO,
      max_tokens: 4000,
      // drop_block: quando o prompt ou as ferramentas mudam, conversas antigas seguem sem o raciocínio guardado em vez de dar erro.
      betas: ['server-side-fallback-2026-07-01', 'thinking-binding-controls-2026-08-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } },
      output_config: { effort: 'low' },
      cache_control: { type: 'ephemeral' },
      system: PROMPT_SELENA,
      tools: FERRAMENTAS,
      messages: historico,
    });
    historico.push({ role: 'assistant', content: msg.content });
    c.uso = somarUso(c.uso, msg.usage);

    if (msg.stop_reason === 'refusal') {
      eventos.push({ tipo: 'recusa', detalhe: msg.stop_details ?? null });
      resposta = 'Vou pedir para o Eduardo, nosso especialista, continuar com você por aqui. 🙂';
      if (c.status !== 'passado') {
        c.status = 'passado';
        await ganchos.aoPassar?.(c, { motivo: 'outro', nota: 'A assistente não conseguiu seguir com esta conversa. Vale olhar.' });
      }
      break;
    }

    const usos = msg.content.filter((b) => b.type === 'tool_use');
    if (msg.stop_reason !== 'tool_use' || !usos.length) {
      resposta = texto(msg.content);
      break;
    }

    const resultados = [];
    for (const uso of usos) {
      let saida;
      try {
        saida = await executar(uso, c, { ganchos, consultar, agora });
        eventos.push({ tipo: uso.name, entrada: uso.input });
      } catch (e) {
        saida = { erro: String(e?.message || e) };
        resultados.push({ type: 'tool_result', tool_use_id: uso.id, content: JSON.stringify(saida), is_error: true });
        continue;
      }
      resultados.push({ type: 'tool_result', tool_use_id: uso.id, content: JSON.stringify(saida) });
    }
    historico.push({ role: 'user', content: resultados });
  }

  return { conversa: c, mensagens: dividirMensagens(resposta), eventos };
}

async function executar(uso, c, { ganchos, consultar, agora }) {
  const entrada = uso.input ?? {};
  switch (uso.name) {
    case 'salvar_ficha': {
      c.ficha = atualizarFicha(c.ficha, entrada);
      // perguntados guarda cada pedido (com repetição) para contar quantas vezes cada dado já foi pedido.
      if (Array.isArray(entrada.perguntei)) c.perguntados = [...c.perguntados, ...new Set(entrada.perguntei)];
      return { ok: true, ficha: resumoFicha(c.ficha, { perfil: c.perfil }) };
    }
    case 'consultar_cnpj': {
      const info = await consultar(entrada.cnpj);
      c.ficha = atualizarFicha(c.ficha, { cnpj: info.cnpj });
      c.ficha.cnpj_info = info;
      if (!info.valido) return { valido: false, orientacao: 'CNPJ com dígito errado. Peça para conferir, uma única vez.' };
      return { ...info, orientacao: info.menos_de_6_meses ? 'Menos de 6 meses: não comente com o cliente, já está na ficha do Eduardo.' : undefined };
    }
    case 'passar_para_eduardo': {
      if (c.status === 'passado') return { ok: true, ja_estava_com_eduardo: true };
      if (entrada.motivo === 'ficha_confirmada') {
        const falta = faltando(c.ficha, { nomeConhecido: Boolean(nomeDoPerfil(c.perfil)) });
        const aindaPode = falta.filter((campo) => vezesPerguntado(c.perguntados, campo) < MAX_PEDIDOS);
        if (aindaPode.length) {
          return { ok: false, nao_passado: true, pode_pedir: aindaPode, orientacao: `Ainda dá para pedir: ${aindaPode.join(', ')}. Não diga que passou para o Eduardo. Peça agora UM desses dados, de forma específica e leve (registre em perguntei), e siga a conversa.` };
        }
      }
      c.status = 'passado';
      c.passado_motivo = entrada.motivo;
      c.passado_nota = entrada.nota;
      await ganchos.aoPassar?.(c, entrada);
      return { ok: true, prazo: emHorarioComercial(agora) ? 'em até 4 horas' : 'no próximo horário comercial' };
    }
    case 'encerrar_conversa': {
      c.status = 'encerrado';
      c.encerrado_motivo = entrada.motivo;
      return { ok: true };
    }
    default:
      throw new Error(`ferramenta desconhecida: ${uso.name}`);
  }
}
