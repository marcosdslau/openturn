import { GrupoAcesso } from '@prisma/client';

const GLOBAL_GRUPOS: string[] = [
  GrupoAcesso.SUPER_ROOT,
  GrupoAcesso.SUPER_ADMIN,
];

/** Ordem de privilégio dos grupos por instituição (espelhada em webapp TenantContext). */
export const GRUPO_PRIORIDADE: string[] = [
  GrupoAcesso.ADMIN,
  GrupoAcesso.GESTOR,
  GrupoAcesso.OPERACAO,
];

export function isGlobalAcessoUser(
  user: { acessos?: { grupo: string }[] } | undefined,
): boolean {
  return !!user?.acessos?.some((a) => GLOBAL_GRUPOS.includes(a.grupo));
}

export function institutionGrupoForUser(
  user:
    | { acessos?: { grupo: string; instituicaoId: number | null }[] }
    | undefined,
  instituicaoCodigo: number,
): GrupoAcesso | null {
  const doInst = (user?.acessos ?? []).filter(
    (a) => a.instituicaoId === instituicaoCodigo,
  );
  if (doInst.length === 0) return null;
  // Mais de um grupo na mesma instituição: vale o de maior privilégio (igual ao front).
  const rank = (g: string) => {
    const i = GRUPO_PRIORIDADE.indexOf(g);
    return i === -1 ? GRUPO_PRIORIDADE.length : i;
  };
  return doInst.reduce((a, b) => (rank(b.grupo) < rank(a.grupo) ? b : a))
    .grupo as GrupoAcesso;
}

export function parseInstituicaoCodigoFromRequest(
  params: Record<string, string | undefined>,
): number | null {
  const raw = params.instituicaoCodigo ?? params.codigoInstituicao;
  if (raw === undefined || raw === '') return null;
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? null : n;
}
