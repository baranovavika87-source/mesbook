const NL = String.fromCharCode(10);
const CR = String.fromCharCode(13);
const DOUBLE_NL = NL + NL;

export const getUserId = () => {
  try {
    const u = JSON.parse(localStorage.getItem('mesbook_user') || '{}');
    return u.id || u.userId || u._id || 1;
  } catch (e) {
    return 1;
  }
};

export const isMediaLink = (word: string) => {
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

export const parseLastMessagePreview = (rawMsg: any, t: any) => {
  if (!rawMsg || typeof rawMsg !== 'string') {
    return { kind: 'empty', text: t.noMessages };
  }

  let text = rawMsg.split(CR).join('').trim();

  if (text.startsWith('> ')) {
    const parts = text.split(DOUBLE_NL);
    if (parts.length > 1) {
      text = parts.slice(1).join(DOUBLE_NL).trim();
    } else {
      text = text.slice(2).trim();
    }
  }

  const hasVoice = text.includes('[VOICE]');
  const hasVideoNote = text.includes('[VIDEO_NOTE]');
  const hasMediaTag = text.includes('[MEDIA]') || text.includes('[media]');

  const words = text.split(NL).join(' ').split(' ');
  const cleanWords: string[] = [];
  let detectedMediaUrl = '';

  for (const w of words) {
    const trimmed = w.trim();
    if (!trimmed) continue;
    if (
      trimmed === '[VOICE]' ||
      trimmed === '[VIDEO_NOTE]' ||
      trimmed === '[MEDIA]' ||
      trimmed === '[media]' ||
      trimmed === '[]'
    ) {
      continue;
    }
    if (trimmed.startsWith('D:') && trimmed.length <= 8) {
      continue;
    }
    if (trimmed.startsWith('[MEDIA]http')) {
      detectedMediaUrl = trimmed.slice(7);
      continue;
    }
    if (isMediaLink(trimmed)) {
      detectedMediaUrl = trimmed;
      continue;
    }
    cleanWords.push(trimmed);
  }

  const cleanText = cleanWords.join(' ').trim();

  if (hasVoice) {
    return { kind: 'voice', text: cleanText || t.voiceMsg };
  }
  if (hasVideoNote) {
    return { kind: 'video_note', text: cleanText || t.videoNoteMsg };
  }
  if (hasMediaTag || detectedMediaUrl) {
    const lowerUrl = detectedMediaUrl.toLowerCase();
    const isVid = lowerUrl.endsWith('.mp4') || lowerUrl.endsWith('.webm') || lowerUrl.endsWith('.mov') || lowerUrl.includes('/video/upload/');
    if (isVid) {
      return { kind: 'video', text: cleanText || t.video };
    }
    return { kind: 'photo', text: cleanText || t.photo };
  }

  return { kind: 'text', text: cleanText || t.noMessages };
};

export const formatChatListTime = (timeRaw: any, lang: 'ru' | 'en') => {
  if (!timeRaw) return '';
  const d = new Date(timeRaw);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday = d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { day: '2-digit', month: '2-digit' });
};
