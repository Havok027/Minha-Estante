/** Modelo de avaliação da Steam: seções com caixas de marcação (□ / ■). */
export interface Section {
  id: string;
  title: string;
  options: string[];
  /** Permite marcar mais de uma opção (ex.: público-alvo). */
  multi?: boolean;
}

export type Answers = Record<string, number[]>;

/** Avaliação completa: marcações + nota pessoal opcional. */
export interface Review {
  answers: Answers;
  note: string;
}

export const EMPTY_REVIEW: Review = { answers: {}, note: "" };

/** Separa o que o backend guarda ({seção: [índices], _note: texto}). */
export function fromStored(raw: Record<string, number[] | string> | null): Review {
  const answers: Answers = {};
  let note = "";
  for (const [k, v] of Object.entries(raw ?? {})) {
    if (k === "_note") note = typeof v === "string" ? v : "";
    else if (Array.isArray(v)) answers[k] = v;
  }
  return { answers, note };
}

export function toStored(r: Review): Record<string, number[] | string> {
  return r.note.trim() ? { ...r.answers, _note: r.note } : { ...r.answers };
}

export const SECTIONS: Section[] = [
  { id: "graficos", title: "Gráficos", options: ["Parece a vida real", "Maravilhosos", "Bons", "Aceitáveis", "Ruins", "É melhor não olhar por muito tempo", "MS-DOS"] },
  { id: "jogabilidade", title: "Jogabilidade", options: ["Excelente", "Boa", "É uma jogabilidade, eu acho", "Mais ou menos", "Prefiro ver a tinta secar", "Nem tente jogar"] },
  { id: "historia", title: "História", options: ["Que história?", "Alguma lore", "Média", "Boa", "Muito boa", "Esse jogo mudou minha vida"] },
  { id: "audio", title: "Áudio", options: ["Meus ouvidos estão no céu", "Muito bom", "Bom", "Ok", "Ruim", "RIP ouvidos"] },
  { id: "trilha", title: "Trilha Sonora", options: ["Coloquei no mudo", "Toca no fundo sem incomodar", "Boa pra jogar escutando Spotify", "Baixei a playlist no celular pra ouvir na rua"] },
  { id: "dificuldade", title: "Dificuldade", options: ["Aperte W e vença", "Fácil", "Fácil de aprender, difícil de dominar", "Exige um pouco de cérebro", "Difícil", "Nível Dark Souls"] },
  { id: "grind", title: "Grind / Esforço", options: ["Praticamente sem grind", "Apenas para rankings", "Grind opcional", "Médio", "Grind excessivo", "Prepare-se para perder a sua vida"] },
  { id: "publico", title: "Público-Alvo", multi: true, options: ["Crianças", "Adolescentes", "Adultos", "Vovó / Vovô"] },
  { id: "requisitos", title: "Requisitos de PC", options: ["Roda até numa calculadora", "PC da Xuxa / Batata", "Decente", "Rápido", "É bom ter um PC forte", "Peça um computador pra NASA"] },
  { id: "tamanho", title: "Tamanho do Jogo", options: ["Cabe num disquete", "Pequeno", "Aceitável", "Bem grande", "Adeus, 1 TB de espaço", "Precisa de um HD próprio", "Hora de comprar um buraco negro"] },
  { id: "duracao", title: "Duração do Jogo", options: ["Termina antes do café esfriar", "Curto", "Médio", "Longo", "Nos vemos no ano que vem"] },
  { id: "vicio", title: "Fator Vício", options: ["Joguei 10 minutos e desinstalei", "Bom para passar o tempo", "Uma partida antes de dormir (mentira)", "Minha vida social acabou"] },
  { id: "replay", title: "Fator Replay", options: ["Zerei e nunca mais abro", "Talvez volte daqui a alguns anos", "Bom para jogar com os amigos de vez em quando", "Jogo infinito / Modo história 100%"] },
  { id: "preco", title: "Preço", options: ["Grátis!", "Vale cada centavo", "Melhor pegar em promoção", "Só se tiver dinheiro sobrando", "Não vale a pena", "É o mesmo que rasgar dinheiro"] },
  { id: "bugs", title: "Bugs", options: ["Que bugs?", "Alguns bugs pequenos", "Começando a irritar", "Simulador de bug", "Os bugs fazem parte do jogo"] },
  { id: "nota", title: "Nota Final", options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] },
];

/**
 * Seções guardadas em ordem crescente (os índices salvos não mudam) que aparecem do maior para o menor.
 * As de qualidade (Gráficos, Jogabilidade, Áudio, Preço, Bugs) já vão do melhor para o pior.
 */
const DESC = new Set(["historia", "trilha", "dificuldade", "grind", "publico", "requisitos", "tamanho", "duracao", "vicio", "replay", "nota"]);

/** Índices das opções na ordem de exibição (maior → menor), na tela e no texto postado. */
export function displayOrder(s: Section): number[] {
  const idx = s.options.map((_, i) => i);
  return DESC.has(s.id) ? idx.reverse() : idx;
}

export const filled = (a: Answers, s: Section): boolean => (a[s.id]?.length ?? 0) > 0;

export const countFilled = (a: Answers): number => SECTIONS.filter((s) => filled(a, s)).length;

export const isComplete = (a: Answers): boolean => countFilled(a) === SECTIONS.length;

/** Marca ou desmarca uma opção (seção de escolha única troca a marcação). */
export function toggle(a: Answers, s: Section, index: number): Answers {
  const cur = a[s.id] ?? [];
  const has = cur.includes(index);
  const next = s.multi
    ? has ? cur.filter((i) => i !== index) : [...cur, index].sort((x, y) => x - y)
    : has ? [] : [index];
  return { ...a, [s.id]: next };
}

/** Nota final (1 a 10) ou null. */
export function finalScore(a: Answers): number | null {
  const i = a.nota?.[0];
  return i === undefined ? null : i + 1;
}

/** Texto pronto para colar na análise da Steam, com □ nas opções e ■ nas marcadas. */
export function buildText(a: Answers, note = "", hardware = ""): string {
  const body = SECTIONS.map((s) => {
    const marked = a[s.id] ?? [];
    const head =
      s.id === "nota"
        ? `=======《 Nota Final: ${finalScore(a) ?? "?"}/10 》=======`
        : `=======《 ${s.title} 》=======`;
    const lines = displayOrder(s).map((i) => `${marked.includes(i) ? "■" : "□"} ${s.options[i]}`);
    return [head, ...lines].join("\n");
  }).join("\n\n");
  const full = note.trim() ? `${body}\n\n=======《 Nota Pessoal 》=======\n${note.trim()}` : body;
  return hardware.trim() ? `Hardware: ${hardware.trim()}\n\n${full}` : full;
}
