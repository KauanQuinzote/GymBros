import { mergeRefreshedProfiles, toBroProfile } from '../domain/mergeRefreshedProfiles';

const bro = (id: string, points = 0) => toBroProfile({ id, name: `Bro ${id}`, bro_points: points });

describe('mergeRefreshedProfiles', () => {
  it('inclui quem entrou e preserva a referência de quem não mudou', () => {
    const partner = bro('p');
    const merged = mergeRefreshedProfiles([bro('me'), partner], [bro('me'), bro('p'), bro('novo')], 'me');
    expect(merged.map((p) => p.id)).toEqual(['me', 'p', 'novo']);
    expect(merged[1]).toBe(partner);
  });

  it('não troca os pontos locais do próprio perfil pelos do servidor', () => {
    const merged = mergeRefreshedProfiles([bro('me', 150), bro('p', 1)], [bro('me', 50), bro('p', 9)], 'me');
    expect(merged.map((p) => p.bro_points)).toEqual([150, 9]);
  });

  it('mantém o próprio perfil e remove quem saiu', () => {
    expect(mergeRefreshedProfiles([bro('me'), bro('saiu')], [], 'me').map((p) => p.id)).toEqual(['me']);
  });
});
