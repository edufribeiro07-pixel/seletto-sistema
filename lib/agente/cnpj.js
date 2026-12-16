// Validação e consulta de CNPJ para o agente SDR.

export const soDigitos = (s) => String(s ?? '').replace(/\D/g, '');

export function cnpjValido(entrada) {
  const c = soDigitos(entrada);
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;
  const dv = (base) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = [...base].reduce((t, d, i) => t + Number(d) * pesos[i], 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(c.slice(0, 12));
  const d2 = dv(c.slice(0, 12) + d1);
  return c.endsWith(`${d1}${d2}`);
}

export const formatarCnpj = (c) => soDigitos(c).replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');

export function mesesDesde(dataIso, hoje = new Date()) {
  const d = new Date(`${dataIso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  let m = (hoje.getUTCFullYear() - d.getUTCFullYear()) * 12 + (hoje.getUTCMonth() - d.getUTCMonth());
  if (hoje.getUTCDate() < d.getUTCDate()) m -= 1;
  return Math.max(0, m);
}

// Consulta pública na BrasilAPI (dados da Receita). Se a consulta falhar, o agente segue só com a validação do dígito.
export async function consultarCnpj(entrada, { fetchFn = fetch, hoje = new Date() } = {}) {
  const cnpj = soDigitos(entrada);
  if (!cnpjValido(cnpj)) return { valido: false, cnpj };
  try {
    const r = await fetchFn(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, { signal: AbortSignal.timeout(6000) });
    if (r.status === 404) return { valido: true, encontrado: false, cnpj };
    if (!r.ok) return { valido: true, consulta: 'indisponivel', cnpj };
    const j = await r.json();
    const meses = mesesDesde(j.data_inicio_atividade, hoje);
    return {
      valido: true,
      encontrado: true,
      cnpj,
      razao_social: j.razao_social,
      situacao: j.descricao_situacao_cadastral,
      abertura: j.data_inicio_atividade,
      meses_aberto: meses,
      menos_de_6_meses: meses !== null && meses < 6,
      mei: j.opcao_pelo_mei === true,
      atividade: j.cnae_fiscal_descricao,
      municipio: j.municipio && `${j.municipio}/${j.uf}`,
    };
  } catch {
    return { valido: true, consulta: 'indisponivel', cnpj };
  }
}
