import { Series, RecommendationScore, UserTasteProfile } from '../types';
import { sogaStorage } from './storage';

export class RecommendationEngine {
  /**
   * Constrói o perfil editorial e de gosto do usuário baseado no histórico de leitura e biblioteca
   */
  public static getUserTasteProfile(): UserTasteProfile {
    const allSeries = sogaStorage.getSeries();
    const progressList = sogaStorage.getReadingProgress();
    const library = sogaStorage.getLibrary();
    const bookmarks = sogaStorage.getBookmarks();

    const genreCounts: Record<string, number> = {};
    const typeCounts: Record<string, number> = {};
    const authorCounts: Record<string, number> = {};

    let totalReadCount = progressList.length;
    let completedCount = progressList.filter((p) => p.completed).length;

    // 1. Processar histórico de progresso
    progressList.forEach((p) => {
      const s = allSeries.find((item) => item.id === p.series_id);
      if (s) {
        const weight = p.completed ? 3 : p.percentage > 50 ? 2 : 1;
        s.genres.forEach((g) => {
          genreCounts[g] = (genreCounts[g] || 0) + weight;
        });
        typeCounts[s.type] = (typeCounts[s.type] || 0) + weight;
        authorCounts[s.author] = (authorCounts[s.author] || 0) + weight;
      }
    });

    // 2. Processar favoritos da biblioteca
    library.forEach((item) => {
      const s = allSeries.find((series) => series.id === item.series_id);
      if (s) {
        const weight = item.is_favorite ? 4 : 2;
        s.genres.forEach((g) => {
          genreCounts[g] = (genreCounts[g] || 0) + weight;
        });
        typeCounts[s.type] = (typeCounts[s.type] || 0) + weight;
      }
    });

    // 3. Processar marcadores de página (bookmarks)
    bookmarks.forEach((b) => {
      const s = allSeries.find((series) => series.id === b.series_id);
      if (s) {
        s.genres.forEach((g) => {
          genreCounts[g] = (genreCounts[g] || 0) + 1;
        });
      }
    });

    // Se o usuário for novo ou sem histórico suficiente, preencher com tendências do catálogo SÖGA
    if (Object.keys(genreCounts).length === 0) {
      allSeries.slice(0, 3).forEach((s) => {
        s.genres.forEach((g) => {
          genreCounts[g] = (genreCounts[g] || 0) + 2;
        });
        typeCounts[s.type] = (typeCounts[s.type] || 0) + 1;
      });
    }

    const sortedGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([genre, count], idx, arr) => {
        const max = arr[0]?.[1] || 1;
        const total = Object.values(genreCounts).reduce((a, b) => a + b, 0) || 1;
        return {
          genre,
          weight: Math.min(100, Math.round((count / max) * 100)),
          count,
          percentage: Math.min(100, Math.round((count / total) * 100)),
        };
      });

    const sortedTypes = Object.entries(typeCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }));

    const favoriteAuthors = Object.entries(authorCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([author]) => author)
      .slice(0, 3);

    const topGenreNames = sortedGenres.slice(0, 2).map((g) => g.genre).join(' & ');
    const topType = sortedTypes[0]?.type || 'MANGA';
    const affinityDescription = `Leitor focado em ${topGenreNames || 'Histórias Épicas'} com preferência pelo formato ${topType}.`;

    return {
      topGenres: sortedGenres,
      preferredTypes: sortedTypes,
      preferredFormats: sortedTypes.map((t) => t.type),
      favoriteAuthors,
      totalReadCount,
      completedCount,
      completedSeriesCount: completedCount,
      affinityDescription,
    };
  }

  /**
   * Gera lista ponderada de recomendações com pontuação de afinidade de 0 a 100%
   */
  public static getRecommendations(limit?: number): RecommendationScore[] {
    const allSeries = sogaStorage.getSeries().filter((s) => s.publication_status === 'PUBLISHED');
    const profile = this.getUserTasteProfile();
    const progressList = sogaStorage.getReadingProgress();
    const library = sogaStorage.getLibrary();

    const topUserGenres = profile.topGenres.slice(0, 4).map((g) => g.genre);
    const topType = profile.preferredTypes[0]?.type;

    // Encontrar a última obra lida para gerar conexões "Porque você leu..."
    const lastProgress = progressList[0];
    const lastSeries = lastProgress ? allSeries.find((s) => s.id === lastProgress.series_id) : null;

    const scoredItems: RecommendationScore[] = allSeries.map((series) => {
      let score = 50; // base score
      const matchReasons: string[] = [];

      // 1. Afinidade de Gêneros (até +30 pontos)
      const matchingGenres = series.genres.filter((g) => topUserGenres.includes(g));
      if (matchingGenres.length > 0) {
        const bonus = Math.min(30, matchingGenres.length * 12);
        score += bonus;
        matchReasons.push(`Combina com seu gosto por ${matchingGenres.slice(0, 2).join(', ')}`);
      }

      // 2. Afinidade por Obra Anterior Lida
      if (lastSeries && lastSeries.id !== series.id) {
        const sharedGenres = series.genres.filter((g) => lastSeries.genres.includes(g));
        if (sharedGenres.length >= 2 || series.author === lastSeries.author) {
          score += 15;
          matchReasons.push(`Semelhante a "${lastSeries.title}" que você leu recentemente`);
        }
      }

      // 3. Formato / Tipo preferido (até +10 pontos)
      if (topType && series.type === topType) {
        score += 10;
        matchReasons.push(`No formato ${series.type} que você mais lê`);
      }

      // 4. Reputação editorial e nota da comunidade (até +15 pontos)
      if (series.rating_avg >= 4.8) {
        score += 12;
        matchReasons.push(`Aclamação crítica: ${series.rating_avg.toFixed(1)} estrelas`);
      } else if (series.rating_avg >= 4.5) {
        score += 8;
      }

      // 5. Penalizar levemente se o usuário já completou a obra
      const alreadyCompleted = progressList.some((p) => p.series_id === series.id && p.completed);
      if (alreadyCompleted) {
        score -= 20;
      }

      // Travar entre 25 e 99% para parecer orgânico e rigoroso
      const finalScore = Math.min(99, Math.max(35, Math.round(score)));

      let affinityBadge: RecommendationScore['affinityBadge'] = 'EXPLORE NOVO';
      if (finalScore >= 88) affinityBadge = 'ALTA AFINIDADE';
      else if (finalScore >= 70) affinityBadge = 'COMPATÍVEL';

      if (matchReasons.length === 0) {
        matchReasons.push('Destaque editorial com alta recomendação da comunidade');
      }

      return {
        series,
        score: finalScore,
        matchReasons,
        dominantGenre: matchingGenres[0] || series.genres[0] || 'Geral',
        matchedSeriesTitle: lastSeries?.title,
        affinityBadge,
      };
    });

    // Ordenar pelas maiores notas de afinidade
    const sorted = scoredItems.sort((a, b) => b.score - a.score);
    return limit ? sorted.slice(0, limit) : sorted;
  }
}
