/**
 * SÖGA Reading Engine - Estimated Reading Time Calculator
 * Estimates reading duration based on average human reading cadence across graphic narrative formats.
 */

export interface ReadingTimeEstimate {
  minutes: number;
  seconds: number;
  formatted: string;
  shortFormatted: string;
  perPageSeconds: number;
}

/**
 * Calculates reading time for a given page count and narrative format.
 * - Manga: ~42s / page (standard panel flow & dialogue)
 * - Webtoon / Manhwa: ~32s / page (vertical continuous scroll cadence)
 * - HQ / Western Comic: ~45s / page (dense captioning & wide spreads)
 * - Graphic Novel: ~50s / page (intricate artistic appreciation)
 * - Novel / Text-heavy: ~90s / page
 */
export function calculateEstimatedReadingTime(
  pageCount: number,
  format?: string
): ReadingTimeEstimate {
  const pages = Math.max(1, pageCount || 1);
  let secondsPerPage = 42;

  const fmt = (format || '').toUpperCase();
  if (fmt === 'WEBTOON' || fmt === 'MANHWA') {
    secondsPerPage = 32;
  } else if (fmt === 'GRAPHIC_NOVEL') {
    secondsPerPage = 50;
  } else if (fmt === 'HQ' || fmt === 'COMIC') {
    secondsPerPage = 45;
  } else if (fmt === 'NOVEL') {
    secondsPerPage = 90;
  }

  const totalSeconds = pages * secondsPerPage;
  const minutes = Math.max(1, Math.round(totalSeconds / 60));

  return {
    minutes,
    seconds: totalSeconds,
    formatted: minutes === 1 ? '1 min de leitura' : `~${minutes} min de leitura`,
    shortFormatted: `${minutes} min`,
    perPageSeconds: secondsPerPage,
  };
}

/**
 * Calculates total estimated reading time for an entire series.
 */
export function calculateSeriesTotalReadingTime(
  totalPageCount: number,
  format?: string
): { hours: number; minutes: number; formatted: string } {
  const estimate = calculateEstimatedReadingTime(totalPageCount, format);
  const totalMin = estimate.minutes;

  if (totalMin < 60) {
    return {
      hours: 0,
      minutes: totalMin,
      formatted: `${totalMin} min`,
    };
  }

  const hours = Math.floor(totalMin / 60);
  const remainingMin = totalMin % 60;

  return {
    hours,
    minutes: remainingMin,
    formatted: remainingMin === 0 ? `${hours}h` : `${hours}h ${remainingMin}min`,
  };
}
