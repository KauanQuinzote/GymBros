# MyBroth - Apple Minimalist Design System 🍎

Este documento define a linguagem visual e as diretrizes de UI/UX do aplicativo **MyBroth**, inspirada no ecossistema **Apple (iOS / Apple Health)**.

---

## 🚫 1. Política Zero Emojis (Zero-Emoji Policy)
- É **estritamente proibido** utilizar emojis na interface gráfica do aplicativo (em títulos, botões, avatares ou cartões).
- **Substitutos Obrigatórios**:
  - Toda a iconografia deve utilizar componentes vetoriais limpos da biblioteca `lucide-react-native`.
  - Avatares de usuário devem utilizar **badges circulares minimalistas com iniciais em caixa alta** (ex: "BA" para Bro Alpha, "BB" para Bro Beta) em fundo gradiente de acrílico.

---

## 🎨 2. Paleta de Cores (Apple Dark Mode)

| Elemento | Hex / HSL | Uso |
| :--- | :--- | :--- |
| **Background Principal** | `#0A0D14` | Fundo geral da tela estilo iOS Dark Deep |
| **Card / Surface** | `#161B26` | Cartões e containers elevados |
| **Bordas Sutis** | `#262F42` | Divisores e bordas finas com raio de curvatura `16px - 24px` |
| **Texto Principal** | `#F8FAFC` | Títulos e números em alta legibilidade |
| **Texto Secundário** | `#94A3B8` | Subtítulos e rótulos auxiliares |
| **Destaque Azul Apple** | `#0A84FF` | Botões primários, links e abas ativas |
| **Verde Status / Live** | `#30D158` | Treino em andamento e botões de conclusão |
| **Laranja Streak / Fire** | `#FF9F0A` | Sequência diária e alertas de carga |
| **Amarelo Points / PR** | `#FFD60A` | Bro Points e conquistas da maromba |

---

## 🔤 3. Tipografia & Layout
Duas famílias, sem exceção (referência: WHOOP usa uma fonte para palavras e outra para números):

| Papel | Fonte | Uso |
|---|---|---|
| Texto e interface | **Inter** (400/500/600/700) | títulos, corpo, botões, rótulos |
| Números medidos | **Barlow Semi Condensed** (500/600/700), classe `font-num` | kg, reps, tempo, pontos, km, contadores |

- **Componentes**: use sempre `Text`/`TextInput` de `src/shared/components/ui`. Eles escolhem o arquivo da fonte a partir das classes de peso (`font-medium`, `font-semibold`, `font-bold`); no React Native cada peso é um arquivo próprio.
- **Escala**: número herói `text-4xl font-num` · número grande `text-3xl font-num` · título `text-2xl font-bold` · cabeçalho `text-[17px] font-semibold` · corpo `text-[15px] font-medium` · auxiliar `text-[13px]` · rótulo `text-[11px] font-semibold uppercase tracking-widest`.
- **Pesos**: Barlow até `600` na tela; `700` só em número único gigante. Condensada + black + pequena fica ilegível.
- **Caixa alta só em rótulo** (11px, tracking largo). Títulos e botões em caixa normal.
- **Valor e unidade**: o número em Barlow, a unidade em Inter menor e apagada (`82,5` + ` kg`). Decimal com vírgula (`formatWeight`/`formatNumber` em `src/shared/utils/numberFormat.ts`).
- **Números Tabulares**: manter `tabular-nums` em timers e contagens para não "pular" durante a contagem.
- **Cartões**: Cantos bem arredondados (`borderRadius: 20` ou `24`), padding interno generoso (`18px` a `24px`), sem sombras chamativas ou neon agressivo.

---

## 🧩 3.1 Padrões de interface
- **Cabeçalho de seção**: `SectionHeader` (rótulo em caixa alta à esquerda, ação em texto à direita).
- **Avatar**: `Avatar` com tons da cor do bro (fundo escuro + letra clara da mesma cor), iniciais em Barlow e ponto verde de presença. Sem gradiente.
- **Tabela de séries**: colunas Série · Anterior · Kg · Reps · Status. "Anterior" mostra a série na mesma posição do último treino (padrão da Hevy).
- **Descanso**: barra com −15 / +15 segundos e reinício.
- **Bloco de métrica**: rótulo, valor e variação vs período anterior, nessa ordem; variação em verde/laranja (diferem também em luminosidade).
- **Navegação inferior**: `BottomTabBar`; a aba ativa é só o azul no ícone e no rótulo, sem fundo. Vermelho fica reservado para ações destrutivas.

## 🏆 4. Conquistas & Gamificação Minimalista
- Conquistas e medalhas são representadas por cartões foscos com ícones vetoriais em círculos coloridos sutis em vez de figuras de troféus 3D ou emojis de arcade.
