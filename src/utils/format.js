// Formatting helpers for timestamps, message text, file sizes, and avatars

export function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatChatListTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (d.toDateString() === now.toDateString()) {
    return formatTime(ts);
  }
  if (diffDays < 7) {
    return d.toLocaleDateString([], { weekday: 'short' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatDateDivider(ts) {
  const d = new Date(ts);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (d.toDateString() === now.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getMessagePreview(msg) {
  if (!msg) return 'No messages yet';
  if (msg.type === 'voice') return `🎤 Voice message (${formatDuration(msg.duration || 5)})`;
  if (msg.type === 'photo') return msg.text ? `🖼️ ${msg.text}` : '🖼️ Photo';
  if (msg.type === 'file') return `📎 ${msg.fileName || 'File'}`;
  if (msg.type === 'sticker') return `${msg.emoji || '✨'} Sticker`;
  if (msg.type === 'gif') return `GIF · ${msg.title || 'Animation'}`;
  if (msg.type === 'poll') return `📊 Poll: ${msg.poll?.question || ''}`;
  if (msg.type === 'location') return `📍 Location: ${msg.locationName || 'Shared Location'}`;
  return msg.text || '';
}
