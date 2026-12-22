export const NL = String.fromCharCode(10);
export const CR = String.fromCharCode(13);
export const DOUBLE_NL = NL + NL;

export const FAST_REACTIONS = ['❤️', '👍', '🔥', '😂', '😢'];

export const getUserId = () => {
  try {
    const u = JSON.parse(localStorage.getItem('mesbook_user') || '{}');
    return u.id || u.userId || u._id || 1;
  } catch (e) {
    return 1;
  }
};

export function declOfNum(n: number, text_forms: string[], lang: 'ru' | 'en') {
  if (!text_forms || text_forms.length < 3) return '';
  n = Math.abs(n || 0) % 100;
  if (lang === 'en') return n === 1 ? text_forms[0] : text_forms[1];
  const n1 = n % 10;
  if (n > 10 && n < 20) return text_forms[2];
  if (n1 > 1 && n1 < 5) return text_forms[1];
  if (n1 === 1) return text_forms[0];
  return text_forms[2];
}

export const isMediaUrl = (word: string) => {
  const lower = word.toLowerCase();
  if (!lower.startsWith('http://') && !lower.startsWith('https://')) return false;
  return (
    lower.includes('cloudinary.com') ||
    lower.includes('/upload/') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp') ||
    lower.endsWith('.gif') ||
    lower.endsWith('.mp4') ||
    lower.endsWith('.webm') ||
    lower.endsWith('.mov')
  );
};

export const stripQuotedPrefix = (raw: string) => {
  if (!raw || typeof raw !== 'string') return '';
  const normalized = raw.split(CR).join('');
  if (normalized.startsWith('> ')) {
    const parts = normalized.split(DOUBLE_NL);
    return parts.slice(1).join(DOUBLE_NL);
  }
  return normalized;
};

export const parseContent = (rawText: any) => {
  if (!rawText || typeof rawText !== 'string') {
    return { text: '', quotedText: null, mediaUrls: [], hasMedia: false, hasText: false, isVideo: false };
  }

  let text = rawText.split(CR).join('');
  const mediaUrls: string[] = [];

  try {
    const lines = text.split(NL);
    const cleanLines: string[] = [];

    for (const line of lines) {
      const words = line.split(' ');
      const cleanWords: string[] = [];

      for (const word of words) {
        const trimmed = word.trim();
        if (!trimmed) continue;

        if (
          trimmed === '[MEDIA]' ||
          trimmed === '[media]' ||
          trimmed === '[VOICE]' ||
          trimmed === '[VIDEO_NOTE]' ||
          trimmed === '[]'
        ) {
          continue;
        }

        if (trimmed.startsWith('[MEDIA]http')) {
          const url = trimmed.slice(7).trim();
          if (url && !mediaUrls.includes(url)) mediaUrls.push(url);
          continue;
        }

        if (isMediaUrl(trimmed)) {
          if (!mediaUrls.includes(trimmed)) mediaUrls.push(trimmed);
          continue;
        }

        cleanWords.push(word);
      }

      const joinedLine = cleanWords.join(' ').trim();
      if (joinedLine) cleanLines.push(joinedLine);
    }

    text = cleanLines.join(NL).trim();
  } catch (e) {}

  let quotedText: string | null = null;
  try {
    if (text.startsWith('> ')) {
      const parts = text.split(DOUBLE_NL);
      if (parts.length > 0) {
        quotedText = parts[0].slice(2).trim();
        text = parts.slice(1).join(DOUBLE_NL).trim();
      }
    }
  } catch (e) {}

  const hasMedia = mediaUrls.length > 0;
  const hasText = Boolean(text) || Boolean(quotedText);
  const firstUrl = mediaUrls[0] ? mediaUrls[0].toLowerCase() : '';
  const isVideo =
    hasMedia &&
    (firstUrl.endsWith('.mp4') ||
      firstUrl.endsWith('.webm') ||
      firstUrl.endsWith('.mov') ||
      firstUrl.endsWith('.ogg') ||
      firstUrl.includes('/video/upload/'));

  return { text, quotedText, mediaUrls, hasMedia, hasText, isVideo };
};
