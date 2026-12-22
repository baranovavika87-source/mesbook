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

export const uploadWithProgress = (
  formData: FormData,
  resourceType: 'auto' | 'video' | 'raw',
  onProgress: (pct: number) => void,
  onCancelRef?: (abortFn: () => void) => void
): Promise<any> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/wrwmuyjl/${resourceType}/upload`);
    if (onCancelRef) onCancelRef(() => xhr.abort());
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.max(5, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { resolve(JSON.parse(xhr.responseText)); } catch (err) { reject(err); }
      } else reject(new Error('Upload error'));
    };
    xhr.onerror = () => reject(new Error('Network error'));
    xhr.onabort = () => reject(new Error('Aborted'));
    xhr.send(formData);
  });
};

export const formatSecTimer = (sec: number | null | undefined) => {
  if (!sec || isNaN(sec) || !isFinite(sec)) return "00:01";
  const m = Math.floor(sec / 60);
  const s = Math.max(1, Math.floor(sec % 60));
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
};

export function declOfNum(n: number, text_forms: string[], lang: 'ru' | 'en') {
  n = Math.abs(n) % 100;
  if (lang === 'en') return n === 1 ? text_forms[0] : text_forms[1];
  const n1 = n % 10;
  if (n > 10 && n < 20) return text_forms[2];
  if (n1 > 1 && n1 < 5) return text_forms[1];
  if (n1 === 1) return text_forms[0];
  return text_forms[2];
}

export const formatLastSeen = (timestamp: number, lang: 'ru' | 'en') => {
  if (!timestamp) return lang === 'ru' ? 'был(а) недавно' : 'last seen recently';
  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.getDate() === now.getDate() && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth() && date.getFullYear() === yesterday.getFullYear();
  const timeStr = date.toLocaleTimeString(lang === 'ru' ? 'ru-RU' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  if (isToday) return lang === 'ru' ? `был(а) в ${timeStr}` : `last seen today at ${timeStr}`;
  if (isYesterday) return lang === 'ru' ? `был(а) вчера в ${timeStr}` : `last seen yesterday at ${timeStr}`;
  let dateStr = date.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'long' });
  if (lang === 'ru') dateStr = dateStr.replace('.', '');
  return lang === 'ru' ? `был(а) ${dateStr} в ${timeStr}` : `last seen ${dateStr} at ${timeStr}`;
};

export const isMsgRead = (msg: any, isSavedChat: boolean) => {
  if (isSavedChat) return true;
  if (!msg) return false;
  return msg.read === true || msg.read === 1 || msg.read === '1' || msg.isRead === true || msg.isRead === 1 || msg.isRead === '1' || msg.status === 'read' || msg.viewed === true;
};

export const formatMsTime = (ms: number) => {
  const totalSeconds = Math.floor(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  const milliseconds = Math.floor((ms % 1000) / 10);
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s},${milliseconds < 10 ? '0' : ''}${milliseconds}`;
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

export const isMediaUrl = (word: string) => {
  const lower = word.toLowerCase();
  if (!lower.startsWith('http://') && !lower.startsWith('https://')) return false;
  return lower.includes('cloudinary.com') || lower.includes('/upload/') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png') || lower.endsWith('.webp') || lower.endsWith('.gif') || lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.mov');
};

export const parseContent = (rawText: any) => {
  if (!rawText || typeof rawText !== 'string') {
    return { text: '', quotedText: null, replyAuthor: null, replyBody: null, forwardedFrom: null, mediaUrls: [], hasMedia: false, hasText: false, isVideo: false, voiceUrl: null, videoNoteUrl: null, fixedDuration: null, fileData: null };
  }
  let text = rawText.split(CR).join('');
  let quotedText: string | null = null;
  let replyAuthor: string | null = null;
  let replyBody: string | null = null;
  let forwardedFrom: string | null = null;

  if (text.startsWith('> ')) {
    const parts = text.split(DOUBLE_NL);
    if (parts.length > 0) {
      const headerRaw = parts[0].slice(2).trim();
      text = parts.slice(1).join(DOUBLE_NL).trim();
      if (headerRaw.startsWith('Переслано от ')) {
        forwardedFrom = headerRaw.slice('Переслано от '.length).trim();
      } else if (headerRaw.startsWith('Forwarded from ')) {
        forwardedFrom = headerRaw.slice('Forwarded from '.length).trim();
      } else {
        quotedText = headerRaw;
        const colonIdx = headerRaw.indexOf(': ');
        if (colonIdx > 0 && colonIdx < 35) {
          replyAuthor = headerRaw.slice(0, colonIdx).trim();
          replyBody = headerRaw.slice(colonIdx + 2).trim();
        } else {
          replyBody = headerRaw;
        }
      }
    }
  }

  let voiceUrl: string | null = null;
  let videoNoteUrl: string | null = null;
  let fixedDuration: number | null = null;
  let fileData: { url: string; name: string; size: string } | null = null;
  const mediaUrls: string[] = [];

  try {
    const lines = text.split(NL);
    const cleanLines: string[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine.startsWith('[FILE] ')) {
        const rawFile = trimmedLine.slice(7).trim();
        const [fUrl, fName, fSize] = rawFile.split('|');
        if (fUrl) fileData = { url: fUrl, name: fName || 'Документ', size: fSize || '' };
        continue;
      }

      const words = line.split(' ');
      const cleanWords: string[] = [];
      let expectVoice = false;
      let expectVideoNote = false;

      for (const word of words) {
        const trimmed = word.trim();
        if (!trimmed) continue;

        if (trimmed === '[VOICE]') { expectVoice = true; continue; }
        if (trimmed === '[VIDEO_NOTE]') { expectVideoNote = true; continue; }
        if (trimmed === '[MEDIA]' || trimmed === '[media]' || trimmed === '[]') continue;

        if (trimmed.startsWith('D:') && trimmed.length <= 8) {
          const dVal = parseFloat(trimmed.slice(2));
          if (!isNaN(dVal)) fixedDuration = dVal;
          continue;
        }

        if (expectVoice && (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:') || trimmed === 'loading')) {
          voiceUrl = trimmed; expectVoice = false; continue;
        }
        if (expectVideoNote && (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:') || trimmed === 'loading')) {
          videoNoteUrl = trimmed; expectVideoNote = false; continue;
        }

        if (trimmed.startsWith('[MEDIA]http')) {
          const u = trimmed.slice(7).trim();
          if (u && !mediaUrls.includes(u)) mediaUrls.push(u);
          continue;
        }

        if (isMediaUrl(trimmed)) {
          if (!mediaUrls.includes(trimmed)) mediaUrls.push(trimmed);
          continue;
        }

        cleanWords.push(word);
      }

      const joined = cleanWords.join(' ').trim();
      if (joined) cleanLines.push(joined);
    }

    text = cleanLines.join(NL).trim();
  } catch (e) {}

  const hasMedia = mediaUrls.length > 0;
  const hasText = Boolean(text) || Boolean(quotedText) || Boolean(forwardedFrom);
  const firstUrl = mediaUrls[0] ? mediaUrls[0].toLowerCase() : '';
  const isVideo = hasMedia && (firstUrl.endsWith('.mp4') || firstUrl.endsWith('.webm') || firstUrl.endsWith('.mov') || firstUrl.endsWith('.ogg') || firstUrl.includes('/video/upload/'));

  return { text, quotedText, replyAuthor, replyBody, forwardedFrom, mediaUrls, hasMedia, hasText, isVideo, voiceUrl, videoNoteUrl, fixedDuration, fileData };
};
