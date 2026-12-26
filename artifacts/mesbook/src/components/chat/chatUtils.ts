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
  resourceType: 'auto' | 'video' | 'image' = 'auto',
  onProgress?: (pct: number) => void,
  onRegisterAbort?: (abortFn: () => void) => void
): Promise<any> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/wrwmuyjl/${resourceType}/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch (e) {
          reject(e);
        }
      } else {
        reject(new Error(`Upload failed: ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error'));
    xhr.onabort = () => reject(new Error('Upload aborted'));

    if (onRegisterAbort) {
      onRegisterAbort(() => xhr.abort());
    }

    xhr.send(formData);
  });
};

export const formatSecTimer = (sec: number) => {
  const total = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export const formatMsTime = (ms: number) => {
  const totalSec = Math.floor((ms || 0) / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor(((ms || 0) % 1000) / 100);
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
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

export function formatLastSeen(lastSeen: any, lang: 'ru' | 'en') {
  if (!lastSeen) return lang === 'ru' ? 'был(а) недавно' : 'last seen recently';
  const d = new Date(lastSeen);
  if (isNaN(d.getTime())) return lang === 'ru' ? 'был(а) недавно' : 'last seen recently';

  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (
    isSameDay &&
    d.getHours() === now.getHours() &&
    d.getMinutes() === now.getMinutes()
  ) {
    return lang === 'ru' ? 'был(а) только что' : 'last seen just now';
  }

  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (isSameDay) {
    return lang === 'ru' ? `был(а) в ${timeStr}` : `last seen at ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();

  if (isYesterday) {
    return lang === 'ru' ? `был(а) вчера в ${timeStr}` : `last seen yesterday at ${timeStr}`;
  }

  const dateStr = d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', {
    day: 'numeric',
    month: 'long'
  });
  return lang === 'ru' ? `был(а) ${dateStr} в ${timeStr}` : `last seen ${dateStr} at ${timeStr}`;
}

export const isMsgRead = (msg: any, isSavedChat: boolean) => {
  if (isSavedChat) return true;
  return (
    msg?.read === true ||
    msg?.read === 1 ||
    msg?.read === '1' ||
    msg?.isRead === true ||
    msg?.isRead === 1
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

const isMediaUrl = (word: string) => {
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

export const parseContent = (rawText: any) => {
  if (!rawText || typeof rawText !== 'string') {
    return {
      text: '',
      quotedText: null as string | null,
      replyAuthor: null as string | null,
      replyBody: null as string | null,
      forwardedFrom: null as string | null,
      mediaUrls: [] as string[],
      hasMedia: false,
      hasText: false,
      isVideo: false,
      voiceUrl: null as string | null,
      videoNoteUrl: null as string | null,
      fixedDuration: 0,
      fileData: null as { url: string; name: string; size: string } | null
    };
  }

  let text = rawText.split(CR).join('');
  let quotedText: string | null = null;
  let replyAuthor: string | null = null;
  let replyBody: string | null = null;
  let forwardedFrom: string | null = null;
  const mediaUrls: string[] = [];
  let voiceUrl: string | null = null;
  let videoNoteUrl: string | null = null;
  let fixedDuration = 0;
  let fileData: { url: string; name: string; size: string } | null = null;

  try {
    if (text.startsWith('> ')) {
      const parts = text.split(DOUBLE_NL);
      const quoteHeader = parts[0].slice(2).trim();
      text = parts.slice(1).join(DOUBLE_NL).trim();

      const lowerHeader = quoteHeader.toLowerCase();
      if (lowerHeader.startsWith('переслано от ')) {
        forwardedFrom = quoteHeader.slice('переслано от '.length).trim();
      } else if (lowerHeader.startsWith('forwarded from ')) {
        forwardedFrom = quoteHeader.slice('forwarded from '.length).trim();
      } else {
        quotedText = quoteHeader;
        const colonIdx = quoteHeader.indexOf(': ');
        if (colonIdx !== -1) {
          replyAuthor = quoteHeader.slice(0, colonIdx).trim();
          replyBody = quoteHeader.slice(colonIdx + 2).trim();
        }
      }
    }
  } catch (e) {}

  try {
    const lines = text.split(NL);
    const cleanLines: string[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();

      if (trimmedLine.startsWith('[FILE] ')) {
        const payload = trimmedLine.slice(7).trim();
        const [url, name, size] = payload.split('|');
        if (url) {
          fileData = {
            url: url.trim(),
            name: (name || 'File').trim(),
            size: (size || '').trim()
          };
        }
        continue;
      }

      if (trimmedLine.startsWith('[VOICE]')) {
        const parts = trimmedLine.replace('[VOICE]', '').trim().split(/\s+/);
        if (parts[0]) voiceUrl = parts[0];
        const durToken = parts.find(p => p.startsWith('D:'));
        if (durToken) fixedDuration = parseFloat(durToken.slice(2)) || 0;
        continue;
      }

      if (trimmedLine.startsWith('[VIDEO_NOTE]')) {
        const parts = trimmedLine.replace('[VIDEO_NOTE]', '').trim().split(/\s+/);
        if (parts[0]) videoNoteUrl = parts[0];
        const durToken = parts.find(p => p.startsWith('D:'));
        if (durToken) fixedDuration = parseFloat(durToken.slice(2)) || 0;
        continue;
      }

      const words = line.split(' ');
      const cleanWords: string[] = [];

      for (const word of words) {
        const trimmed = word.trim();
        if (!trimmed) continue;

        if (
          trimmed === '[MEDIA]' ||
          trimmed === '[media]' ||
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

  return {
    text,
    quotedText,
    replyAuthor,
    replyBody,
    forwardedFrom,
    mediaUrls,
    hasMedia,
    hasText,
    isVideo,
    voiceUrl,
    videoNoteUrl,
    fixedDuration,
    fileData
  };
};
