import { Achievement, AchievementCategory, AchievementMetric, AchievementSchema } from './types';

/** Recompensa por nível (1 a 6). Conquistas avulsas valem STANDALONE_REWARD. */
export const TIER_REWARDS = [10, 25, 50, 100, 150, 200] as const;
export const STANDALONE_REWARD = 50;

export const TIER_LABELS = ['Bronze', 'Prata', 'Ouro', 'Platina', 'Diamante', 'Lenda'] as const;

interface TierDefinition {
  threshold: number;
  name: string;
}

export interface AchievementTrack {
  id: string;
  name: string;
  category: AchievementCategory;
  metric: AchievementMetric;
  icon_name: string;
  secret?: boolean;
  /** Descrição de um nível, a partir do alvo. */
  describe: (threshold: number) => string;
  tiers: TierDefinition[];
}

const fmt = (n: number) => n.toLocaleString('pt-BR');
const t = (threshold: number, name: string): TierDefinition => ({ threshold, name });

export const ACHIEVEMENT_TRACKS: AchievementTrack[] = [
  {
    id: 'strength-max-weight', name: 'Peso Pesado', category: 'strength', metric: 'max_weight_kg', icon_name: 'Dumbbell',
    describe: (n) => `Faça uma série de trabalho com ${fmt(n)} kg ou mais.`,
    tiers: [t(40, 'Primeiras Anilhas'), t(60, 'Ganhando Peso'), t(80, 'Carga Séria'), t(100, 'Clube 100'), t(140, 'Peso Pesado')],
  },
  {
    id: 'strength-working-sets', name: 'Operário', category: 'strength', metric: 'working_sets', icon_name: 'Layers',
    describe: (n) => `Registre ${fmt(n)} séries de trabalho.`,
    tiers: [t(50, 'Mão na Massa'), t(250, 'Operário'), t(1000, 'Mil Séries'), t(2500, 'Incansável')],
  },
  {
    id: 'strength-records', name: 'Quebra-Recordes', category: 'strength', metric: 'personal_records', icon_name: 'Trophy',
    describe: (n) => (n === 1 ? 'Bata seu primeiro recorde pessoal.' : `Bata ${fmt(n)} recordes pessoais.`),
    tiers: [t(1, 'Primeiro Recorde'), t(10, 'Evolução Constante'), t(25, 'Quebra-Recordes'), t(50, 'Sem Teto'), t(100, 'Recordista')],
  },
  {
    id: 'strength-session-volume', name: 'Tonelada', category: 'strength', metric: 'best_session_volume_kg', icon_name: 'Weight',
    describe: (n) => `Levante ${fmt(n)} kg de volume num único treino.`,
    tiers: [t(2500, 'Volume em Alta'), t(5000, 'Meia Dezena'), t(10000, 'Tonelada'), t(15000, 'Treino Monstro')],
  },
  {
    id: 'consistency-workouts', name: 'Frequentador', category: 'consistency', metric: 'workouts_completed', icon_name: 'CalendarCheck',
    describe: (n) => (n === 1 ? 'Conclua seu primeiro treino.' : `Conclua ${fmt(n)} treinos.`),
    tiers: [t(1, 'Primeiro Treino'), t(10, 'Dez Treinos'), t(25, 'Pegando o Ritmo'), t(50, 'Meio Centenário'), t(100, 'Century Club'), t(250, 'Lenda da Academia')],
  },
  {
    id: 'consistency-streak', name: 'Sequência', category: 'consistency', metric: 'best_streak_days', icon_name: 'Flame',
    describe: (n) => `Treine ${fmt(n)} dias seguidos.`,
    tiers: [t(3, 'Três Dias'), t(7, 'Uma Semana'), t(14, 'Duas Semanas'), t(30, 'Um Mês'), t(60, 'Dois Meses'), t(100, 'Cem Dias')],
  },
  {
    id: 'consistency-perfect-weeks', name: 'Semana Perfeita', category: 'consistency', metric: 'perfect_weeks', icon_name: 'CalendarRange',
    describe: (n) => (n === 1 ? 'Treine 4 vezes ou mais na mesma semana.' : `Tenha ${fmt(n)} semanas com 4 treinos ou mais.`),
    tiers: [t(1, 'Semana Perfeita'), t(4, 'Mês Perfeito'), t(12, 'Trimestre Perfeito'), t(26, 'Semestre Perfeito')],
  },
  {
    id: 'consistency-leg-day', name: 'Leg Day', category: 'consistency', metric: 'best_leg_week_streak', icon_name: 'Footprints',
    describe: (n) => `Treine perna em ${fmt(n)} semanas seguidas.`,
    tiers: [t(2, 'Não Pulou o Leg Day'), t(4, 'Pernas de Respeito'), t(8, 'Base Sólida'), t(12, 'Pernas de Aço')],
  },
  {
    id: 'cardio-workouts', name: 'Cardio em Dia', category: 'cardio', metric: 'cardio_workouts', icon_name: 'HeartPulse',
    describe: (n) => (n === 1 ? 'Registre cardio num treino.' : `Registre cardio em ${fmt(n)} treinos.`),
    tiers: [t(1, 'Primeiro Cardio'), t(10, 'Coração em Dia'), t(25, 'Cardio Fiel'), t(50, 'Motor Ligado')],
  },
  {
    id: 'cardio-distance', name: 'Maratonista', category: 'cardio', metric: 'cardio_km', icon_name: 'Route',
    describe: (n) => `Acumule ${fmt(n)} km de cardio.`,
    tiers: [t(10, 'Dez Quilômetros'), t(42, 'Maratonista'), t(100, 'Cem Quilômetros'), t(250, 'Ultramaratonista')],
  },
  {
    id: 'cardio-minutes', name: 'Fôlego', category: 'cardio', metric: 'cardio_minutes', icon_name: 'Timer',
    describe: (n) => `Acumule ${fmt(n)} minutos de cardio.`,
    tiers: [t(60, 'Uma Hora'), t(300, 'Fôlego'), t(1000, 'Mil Minutos'), t(3000, 'Pulmão de Aço')],
  },
  {
    id: 'challenges-dropsets', name: 'Drop-set Master', category: 'challenges', metric: 'dropsets', icon_name: 'TrendingDown',
    describe: (n) => (n === 1 ? 'Faça seu primeiro drop-set.' : `Faça ${fmt(n)} drop-sets.`),
    tiers: [t(1, 'Primeiro Drop'), t(10, 'Até a Falha'), t(50, 'Drop-set Master')],
  },
  {
    id: 'challenges-bisets', name: 'Bi-set Master', category: 'challenges', metric: 'bisets', icon_name: 'Repeat',
    describe: (n) => (n === 1 ? 'Faça seu primeiro bi-set.' : `Faça ${fmt(n)} séries em bi-set.`),
    tiers: [t(1, 'Dupla Dinâmica'), t(10, 'Sem Descanso'), t(50, 'Bi-set Master')],
  },
  {
    id: 'challenges-weekend', name: 'Fim de Semana', category: 'challenges', metric: 'weekend_workouts', icon_name: 'Sun',
    describe: (n) => `Treine ${fmt(n)} vezes no sábado ou no domingo.`,
    tiers: [t(5, 'Sem Folga'), t(20, 'Guerreiro de Fim de Semana')],
  },
  {
    id: 'challenges-early', name: 'Madrugador', category: 'challenges', metric: 'early_workouts', icon_name: 'Sunrise', secret: true,
    describe: (n) => (n === 1 ? 'Comece um treino antes das 6h.' : `Comece ${fmt(n)} treinos antes das 6h.`),
    tiers: [t(1, 'Madrugador'), t(10, 'Antes do Sol')],
  },
  {
    id: 'challenges-late', name: 'Coruja', category: 'challenges', metric: 'late_workouts', icon_name: 'Moon', secret: true,
    describe: (n) => (n === 1 ? 'Comece um treino a partir das 22h.' : `Comece ${fmt(n)} treinos a partir das 22h.`),
    tiers: [t(1, 'Coruja'), t(10, 'Turno da Noite')],
  },
  {
    id: 'challenges-triple-pr', name: 'Triplo PR', category: 'challenges', metric: 'max_prs_in_session', icon_name: 'Zap', secret: true,
    describe: () => 'Bata recorde em 3 exercícios no mesmo treino.',
    tiers: [t(3, 'Triplo PR')],
  },
  {
    id: 'challenges-iron-bro', name: 'Iron Bro', category: 'challenges', metric: 'max_bench_kg', icon_name: 'Shield', secret: true,
    describe: () => 'Faça supino com 100 kg ou mais.',
    tiers: [t(100, 'Iron Bro')],
  },
  {
    id: 'social-distinct-bros', name: 'Provocador', category: 'social', metric: 'distinct_bros_nudged', icon_name: 'Users',
    describe: (n) => (n === 1 ? 'Provoque um bro.' : `Provoque ${fmt(n)} bros diferentes.`),
    tiers: [t(1, 'Primeira Provocação'), t(3, 'Agitador'), t(5, 'Provocador'), t(10, 'Alma da Comunidade')],
  },
  {
    id: 'social-nudge-days', name: 'Presença Social', category: 'social', metric: 'nudge_days', icon_name: 'MessageCircle',
    describe: (n) => `Provoque alguém em ${fmt(n)} dias diferentes.`,
    tiers: [t(3, 'Sempre Presente'), t(15, 'Voz da Academia'), t(50, 'Lenda do Chilling')],
  },
];

const buildTrack = (track: AchievementTrack): Achievement[] =>
  track.tiers.map((tier, index) =>
    AchievementSchema.parse({
      id: track.tiers.length === 1 ? track.id : `${track.id}-${tier.threshold}`,
      name: tier.name,
      description: track.describe(tier.threshold),
      category: track.category,
      points_reward: track.tiers.length === 1 ? STANDALONE_REWARD : TIER_REWARDS[index],
      icon_name: track.icon_name,
      is_secret: track.secret ?? false,
      required_progress: tier.threshold,
      metric: track.metric,
      track_id: track.id,
      tier: index + 1,
    })
  );

/** Catálogo completo, validado com Zod ao carregar o módulo. */
export const ACHIEVEMENTS: Achievement[] = ACHIEVEMENT_TRACKS.flatMap(buildTrack);
