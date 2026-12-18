export type BadgeCategory = 'LEITURA' | 'ENGAJAMENTO' | 'SOCIAL' | 'FIDELIDADE' | 'SECRETA';
export type BadgeRarity = 'COMUM' | 'RARO' | 'ÉPICO' | 'LENDÁRIO';

export interface Badge {
  id: string;
  title: string;
  description: string;
  category: BadgeCategory;
  rarity: BadgeRarity;
  target: number;
  icon: string;
}

export interface UserBadgeProgress {
  badgeId: string;
  current: number;
  unlocked: boolean;
  unlockedAt?: string;
  isPinned: boolean;
}

export const SOGA_BADGES: Badge[] = [
  { id: 'first_page', title: 'Primeira Página', description: 'Leia seu primeiro capítulo na YOMI.', category: 'LEITURA', rarity: 'COMUM', target: 1, icon: 'BookOpen' },
  { id: 'marathon_5', title: 'Maratonista Iniciante', description: 'Conclua 5 capítulos diferentes.', category: 'LEITURA', rarity: 'COMUM', target: 5, icon: 'Zap' },
  { id: 'marathon_25', title: 'Devorador de Quadros', description: 'Conclua 25 capítulos no catálogo.', category: 'LEITURA', rarity: 'RARO', target: 25, icon: 'Flame' },
  { id: 'marathon_100', title: 'Lenda dos Balões', description: 'Conclua 100 capítulos publicados.', category: 'LEITURA', rarity: 'LENDÁRIO', target: 100, icon: 'Crown' },
  { id: 'time_15m', title: 'Imersão Inicial', description: 'Accumule 15 minutos de leitura ativa.', category: 'LEITURA', rarity: 'COMUM', target: 15, icon: 'Timer' },
  { id: 'time_2h', title: 'Sessão Noturna', description: 'Accumule 120 minutos lendo obras digitais.', category: 'LEITURA', rarity: 'RARO', target: 120, icon: 'Moon' },
  { id: 'time_10h', title: 'Sábio do Arquivo', description: 'Accumule 600 minutos de leitura na plataforma.', category: 'LEITURA', rarity: 'ÉPICO', target: 600, icon: 'Clock' },
  { id: 'note_taker', title: 'Anotador Atento', description: 'Registre 3 anotações privadas em páginas.', category: 'ENGAJAMENTO', rarity: 'COMUM', target: 3, icon: 'StickyNote' },
  { id: 'archivist', title: 'Arquivista Pessoal', description: 'Salve 5 marcadores de páginas favoritas.', category: 'ENGAJAMENTO', rarity: 'COMUM', target: 5, icon: 'Bookmark' },
  { id: 'curator', title: 'Curador de Listas', description: 'Crie uma coleção temática no perfil.', category: 'ENGAJAMENTO', rarity: 'RARO', target: 1, icon: 'FolderHeart' },
  { id: 'critic', title: 'Crítico da Comunidade', description: 'Avalie obras para ajudar outros leitores.', category: 'ENGAJAMENTO', rarity: 'RARO', target: 3, icon: 'Star' },
  { id: 'voice_reader', title: 'Voz Presente', description: 'Participe das discussões nos capítulos.', category: 'SOCIAL', rarity: 'COMUM', target: 1, icon: 'MessageSquare' },
  { id: 'ambassador', title: 'Embaixador YOMI', description: 'Compartilhe seu link de indicação.', category: 'SOCIAL', rarity: 'RARO', target: 1, icon: 'Users' },
  { id: 'guild_leader', title: 'Líder da Guilda', description: 'Convide novos leitores para explorar obras.', category: 'SOCIAL', rarity: 'ÉPICO', target: 5, icon: 'Shield' },
  { id: 'offline_traveler', title: 'Leitor Sem Fronteiras', description: 'Baixe um capítulo para leitura offline.', category: 'FIDELIDADE', rarity: 'COMUM', target: 1, icon: 'Download' },
  { id: 'collector_fav', title: 'Coração Fiel', description: 'Favorite 3 séries diferentes na YOMI.', category: 'FIDELIDADE', rarity: 'RARO', target: 3, icon: 'Heart' },
  { id: 'explorer_genres', title: 'Explorador Multiversal', description: 'Leia obras de 3 gêneros distintos.', category: 'FIDELIDADE', rarity: 'ÉPICO', target: 3, icon: 'Compass' },
  { id: 'night_owl', title: 'Coruja da Madrugada', description: 'Desbloqueada ao ler após a meia-noite.', category: 'SECRETA', rarity: 'ÉPICO', target: 1, icon: 'Sparkles' },
  { id: 'founder_mark', title: 'Marca da Fundação', description: 'Membro verificado com conta ativa na YOMI.', category: 'SECRETA', rarity: 'LENDÁRIO', target: 1, icon: 'Award' },
];
