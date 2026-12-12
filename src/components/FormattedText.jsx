import React from 'react';

// Lightweight Telegram-style rich text parser: **bold**, __italic__, `code`, @mention, #hashtag, URLs
export default function FormattedText({ text = '' }) {
  if (!text) return null;

  const lines = text.split('\n');

  const renderInline = (line, lineIdx) => {
    const tokenRegex = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|https?:\/\/[^\s]+|@[a-zA-Z0-9_]+|#[a-zA-Z0-9_]+)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      const key = `${lineIdx}-${match.index}`;

      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(<strong key={key}>{token.slice(2, -2)}</strong>);
      } else if (token.startsWith('__') && token.endsWith('__')) {
        parts.push(<em key={key}>{token.slice(2, -2)}</em>);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code key={key} className="tg-inline-code">
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('http://') || token.startsWith('https://')) {
        parts.push(
          <a
            key={key}
            href={token}
            target="_blank"
            rel="noopener noreferrer"
            className="tg-link"
            onClick={(e) => e.stopPropagation()}
          >
            {token}
          </a>
        );
      } else if (token.startsWith('@') || token.startsWith('#')) {
        parts.push(
          <span key={key} className="tg-mention">
            {token}
          </span>
        );
      } else {
        parts.push(token);
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return parts;
  };

  return (
    <span className="tg-formatted-text">
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {renderInline(line, i)}
          {i < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </span>
  );
}
