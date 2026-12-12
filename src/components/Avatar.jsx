import React from 'react';
import { Bookmark, Bot, Megaphone, Users, BadgeCheck } from 'lucide-react';
import { getInitials } from '../utils/format';

export default function Avatar({
  name,
  type = 'private',
  color,
  imageUrl,
  size = 46,
  online = false,
  verified = false,
  storyRing = false,
  storyViewed = false,
}) {
  const fontSize = Math.max(12, Math.floor(size * 0.36));

  return (
    <div
      className={`tg-avatar-wrap ${storyRing ? 'has-story' : ''} ${
        storyViewed ? 'story-viewed' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <div
        className="tg-avatar"
        style={{
          width: size,
          height: size,
          background: imageUrl ? 'transparent' : color || 'linear-gradient(135deg, #2a9ef1, #72d5fd)',
          fontSize,
        }}
      >
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="tg-avatar-img" />
        ) : type === 'saved' ? (
          <Bookmark size={size * 0.46} fill="currentColor" />
        ) : type === 'bot' ? (
          <Bot size={size * 0.5} />
        ) : type === 'channel' ? (
          <Megaphone size={size * 0.44} />
        ) : type === 'group' ? (
          <Users size={size * 0.46} />
        ) : (
          <span>{getInitials(name)}</span>
        )}
      </div>
      {online && type === 'private' && <span className="tg-online-dot" />}
      {verified && (
        <span className="tg-verified-badge" title="Verified">
          <BadgeCheck size={14} fill="#2ea6ff" color="#fff" />
        </span>
      )}
    </div>
  );
}
