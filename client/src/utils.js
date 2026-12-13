export const money = (n) =>
  n == null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);
export const money2 = (n) =>
  n == null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'BRL' }).format(n);
export const num = (n) => (n == null ? '—' : new Intl.NumberFormat('en-US').format(n));

export const compactNum = (n) => {
  if (n == null) return '—';
  const abs = Math.abs(n);
  if (abs === 0) return '0';
  if (abs >= 1e6) return `${+(n / 1e6).toFixed(1)}M`.replace(/\.0M$/, 'M');
  if (abs >= 1e3) return `${+(n / 1e3).toFixed(1)}K`.replace(/\.0K$/, 'K');
  return String(Math.round(n));
};

export const compactMoney = (n) => (n == null ? '—' : `R$${compactNum(n)}`);

export const dateStr = (d, fallback = '—') => (d ? new Date(d).toLocaleDateString('en-GB') : fallback);
export const short = (id) => (id ? id.slice(0, 8) + '…' : '—');

export const titleCase = (s) =>
  s ? String(s).replace(/\b\w+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()) : '';

export const formatPlace = (city, state) => {
  if (!city && !state) return '—';
  const c = city ? titleCase(city) : '';
  return c && state ? `${c}, ${state}` : c || state;
};

const CATEGORY_OVERRIDES = {
  health_beauty: 'Health & Beauty',
};

export const formatCategory = (cat) => {
  if (!cat) return 'Unknown';
  if (CATEGORY_OVERRIDES[cat]) return CATEGORY_OVERRIDES[cat];
  return titleCase(String(cat).replace(/_/g, ' '));
};

const PT_PHRASES = [
  [/chegou antes do prazo/gi, 'arrived ahead of schedule'],
  [/antes do prazo/gi, 'ahead of schedule'],
  [/no prazo/gi, 'on time'],
  [/fora do prazo/gi, 'late'],
  [/entrega r[aá]pida/gi, 'fast delivery'],
  [/muito bom/gi, 'very good'],
  [/muito boa/gi, 'very good'],
  [/muito r[aá]pido/gi, 'very fast'],
  [/muito satisfeita?/gi, 'very satisfied'],
  [/superou as expectativas/gi, 'exceeded expectations'],
  [/n[aã]o chegou/gi, 'did not arrive'],
  [/n[aã]o recebi/gi, 'did not receive'],
  [/n[aã]o recomendo/gi, 'do not recommend'],
  [/com defeito/gi, 'defective'],
  [/ótima qualidade|otima qualidade/gi, 'great quality'],
  [/boa qualidade/gi, 'good quality'],
  [/excelente produto/gi, 'excellent product'],
  [/ótimo produto|otimo produto/gi, 'great product'],
  [/produto excelente/gi, 'excellent product'],
  [/tudo certo/gi, 'everything was fine'],
  [/tudo ok/gi, 'everything ok'],
  [/sem problemas/gi, 'no problems'],
  [/bem embalado/gi, 'well packaged'],
];

const PT_WORDS = {
  adorei: 'loved it',
  amei: 'loved it',
  recomendo: 'recommend',
  excelente: 'excellent',
  ótimo: 'great',
  otimo: 'great',
  ótima: 'great',
  otima: 'great',
  maravilhoso: 'wonderful',
  maravilhosa: 'wonderful',
  perfeito: 'perfect',
  perfeita: 'perfect',
  bom: 'good',
  boa: 'good',
  rápido: 'fast',
  rapido: 'fast',
  rápida: 'fast',
  rapida: 'fast',
  chegou: 'arrived',
  recebi: 'received',
  produto: 'product',
  entrega: 'delivery',
  prazo: 'deadline',
  qualidade: 'quality',
  parabéns: 'congratulations',
  parabens: 'congratulations',
  obrigado: 'thank you',
  obrigada: 'thank you',
  atrasado: 'delayed',
  atrasada: 'delayed',
  atraso: 'delay',
  péssimo: 'terrible',
  pessimo: 'terrible',
  horrível: 'horrible',
  horrivel: 'horrible',
  ruim: 'bad',
  defeito: 'defect',
  quebrado: 'broken',
  errado: 'wrong',
  errada: 'wrong',
  faltando: 'missing',
  loja: 'store',
  vendedor: 'seller',
  compraria: 'would buy',
  novamente: 'again',
  gostei: 'liked it',
  satisfeito: 'satisfied',
  satisfeita: 'satisfied',
  lindo: 'beautiful',
  linda: 'beautiful',
  super: 'super',
  muito: 'very',
  não: 'not',
  nao: 'not',
  com: 'with',
  sem: 'without',
  para: 'for',
  porém: 'however',
  porem: 'however',
  mas: 'but',
  e: 'and',
};

export const translatePtReview = (text) => {
  if (!text) return '';
  let out = text;
  for (const [pattern, rep] of PT_PHRASES) out = out.replace(pattern, rep);
  out = out.replace(/\b[\p{L}]+\b/gu, (w) => PT_WORDS[w.toLowerCase()] || w);
  return out;
};

export const STATUSES = ['created', 'approved', 'invoiced', 'processing', 'shipped', 'delivered', 'unavailable', 'canceled'];
export const COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b'];
