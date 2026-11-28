import { institutionGrupoForUser } from './institution-role.util';

describe('institutionGrupoForUser', () => {
  it('usa o grupo de maior privilégio quando há dois na mesma instituição', () => {
    const user = {
      acessos: [
        { grupo: 'GESTOR', instituicaoId: 103 },
        { grupo: 'ADMIN', instituicaoId: 103 },
        { grupo: 'OPERACAO', instituicaoId: 7 },
      ],
    };
    expect(institutionGrupoForUser(user, 103)).toBe('ADMIN');
    expect(institutionGrupoForUser(user, 7)).toBe('OPERACAO');
  });

  it('retorna null sem acesso à instituição', () => {
    expect(institutionGrupoForUser({ acessos: [{ grupo: 'ADMIN', instituicaoId: 1 }] }, 2)).toBeNull();
    expect(institutionGrupoForUser(undefined, 2)).toBeNull();
  });
});
