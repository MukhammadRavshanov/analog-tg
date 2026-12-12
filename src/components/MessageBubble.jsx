import React, { useState, useRef, useEffect } from 'react';
import {
  Check,
  CheckCheck,
  Play,
  Pause,
  FileText,
  Download,
  Eye,
  MapPin,
  BarChart2,
  CheckCircle2,
} from 'lucide-react';
import { useTelegram } from '../context/TelegramContext';
import FormattedText from './FormattedText';
import { formatTime, formatDuration, formatBytes, getMessagePreview } from '../utils/format';

export default function MessageBubble({ msg, chat, onContextMenu }) {
  const {
    selectedMsgs,
    toggleSelectMsg,
    highlightedMsgId,
    jumpToMessage,
    setReplyTo,
    toggleReaction,
    votePoll,
    openModal,
  } = useTelegram();

  const isOut = msg.senderId === 'me';
  const isChannel = chat.type === 'channel';
  const isGroup = chat.type === 'group';
  const isSelected = selectedMsgs.includes(msg.id);
  const isHighlighted = highlightedMsgId === msg.id;

  const repliedMsg = msg.replyToId
    ? chat.messages.find((m) => m.id === msg.replyToId)
    : null;

  // Voice playback state
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const audioRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  const toggleVoice = (e) => {
    e.stopPropagation();
    if (msg.audioUrl) {
      if (!audioRef.current) {
        audioRef.current = new Audio(msg.audioUrl);
        audioRef.current.onended = () => {
          setPlaying(false);
          setProgress(0);
        };
        audioRef.current.ontimeupdate = () => {
          if (audioRef.current.duration) {
            setProgress(audioRef.current.currentTime / audioRef.current.duration);
          }
        };
      }
      audioRef.current.playbackRate = speed;
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        audioRef.current.play().catch(() => {});
        setPlaying(true);
      }
    } else {
      // Simulated waveform playback for demo voice messages
      if (playing) {
        clearInterval(timerRef.current);
        setPlaying(false);
      } else {
        setPlaying(true);
        const totalMs = ((msg.duration || 8) * 1000) / speed;
        const stepMs = 80;
        timerRef.current = setInterval(() => {
          setProgress((prev) => {
            const next = prev + stepMs / totalMs;
            if (next >= 1) {
              clearInterval(timerRef.current);
              setPlaying(false);
              return 0;
            }
            return next;
          });
        }, stepMs);
      }
    }
  };

  const cycleSpeed = (e) => {
    e.stopPropagation();
    const next = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const reactionEntries = Object.entries(msg.reactions || {});
  const isSticker = msg.type === 'sticker';

  const handleBubbleClick = () => {
    if (selectedMsgs.length > 0) {
      toggleSelectMsg(msg.id);
    }
  };

  return (
    <div
      id={`msg-${msg.id}`}
      className={`tg-msg-row ${isOut && !isChannel ? 'out' : 'in'} ${
        isSelected ? 'selected' : ''
      } ${isHighlighted ? 'highlighted' : ''}`}
      onClick={handleBubbleClick}
      onDoubleClick={() => {
        if (selectedMsgs.length === 0) setReplyTo(msg);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu(e, msg);
      }}
    >
      {selectedMsgs.length > 0 && (
        <div className={`tg-msg-select-box ${isSelected ? 'checked' : ''}`}>
          {isSelected && <Check size={14} strokeWidth={3} />}
        </div>
      )}

      <div
        className={`tg-msg-bubble ${isSticker ? 'sticker-bubble' : ''} ${
          msg.type === 'photo' && !msg.text ? 'media-only' : ''
        }`}
      >
        {/* Group sender name */}
        {isGroup && !isOut && !isSticker && (
          <div
            className="tg-msg-sender"
            style={{ color: msg.senderColor || 'var(--text-accent)' }}
          >
            {msg.senderName}
          </div>
        )}

        {/* Forwarded header */}
        {msg.forwardedFrom && (
          <div className="tg-msg-forwarded">
            Forwarded from <strong>{msg.forwardedFrom}</strong>
          </div>
        )}

        {/* Reply Quote */}
        {repliedMsg && (
          <div
            className="tg-reply-quote"
            onClick={(e) => {
              e.stopPropagation();
              jumpToMessage(repliedMsg.id);
            }}
          >
            <div className="tg-reply-quote-name">{repliedMsg.senderName}</div>
            <div className="tg-reply-quote-text">
              {getMessagePreview(repliedMsg)}
            </div>
          </div>
        )}

        {/* Message Body by Type */}
        {msg.type === 'text' && (
          <div className="tg-msg-text">
            <FormattedText text={msg.text} />
          </div>
        )}

        {msg.type === 'sticker' && (
          <div className="tg-sticker-card" style={{ background: msg.bg }}>
            <span className="tg-sticker-emoji">{msg.emoji}</span>
            <span className="tg-sticker-label">{msg.label}</span>
          </div>
        )}

        {msg.type === 'gif' && (
          <div className="tg-gif-card" style={{ background: msg.color }}>
            <span className="tg-gif-badge">GIF</span>
            <div className="tg-gif-emoji">{msg.emoji}</div>
            <div className="tg-gif-caption">{msg.caption}</div>
          </div>
        )}

        {msg.type === 'photo' && (
          <div className="tg-photo-wrap">
            <img
              src={msg.imageUrl}
              alt={msg.text || 'Photo'}
              className="tg-msg-photo"
              onClick={(e) => {
                if (selectedMsgs.length > 0) return;
                e.stopPropagation();
                openModal('lightbox', {
                  imageUrl: msg.imageUrl,
                  caption: msg.text,
                  senderName: msg.senderName,
                });
              }}
            />
            {msg.text && (
              <div className="tg-msg-text tg-photo-caption">
                <FormattedText text={msg.text} />
              </div>
            )}
          </div>
        )}

        {msg.type === 'file' && (
          <div className="tg-file-card">
            <div className="tg-file-icon">
              <FileText size={22} />
            </div>
            <div className="tg-file-info">
              <div className="tg-file-name">{msg.fileName}</div>
              <div className="tg-file-size">{formatBytes(msg.fileSize)}</div>
            </div>
            {msg.fileUrl && (
              <a
                href={msg.fileUrl}
                download={msg.fileName}
                className="tg-file-dl"
                onClick={(e) => e.stopPropagation()}
                title="Download"
              >
                <Download size={18} />
              </a>
            )}
          </div>
        )}

        {msg.type === 'voice' && (
          <div className="tg-voice-card">
            <button className="tg-voice-play" onClick={toggleVoice}>
              {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
            </button>
            <div className="tg-voice-body">
              <div className="tg-voice-bars">
                {(msg.waveform || [30, 50, 80, 40, 65, 90, 55, 70, 35, 60, 45, 75, 50, 30]).map(
                  (h, i, arr) => {
                    const active = i / arr.length <= progress;
                    return (
                      <span
                        key={i}
                        className={`tg-voice-bar ${active ? 'active' : ''}`}
                        style={{ height: `${Math.max(18, h)}%` }}
                      />
                    );
                  }
                )}
              </div>
              <div className="tg-voice-meta">
                <span>
                  {playing
                    ? formatDuration(progress * (msg.duration || 8))
                    : formatDuration(msg.duration || 8)}
                </span>
                <button className="tg-voice-speed" onClick={cycleSpeed}>
                  {speed}x
                </button>
              </div>
            </div>
          </div>
        )}

        {msg.type === 'location' && (
          <div className="tg-location-card">
            <div className="tg-location-map">
              <MapPin size={28} className="tg-location-pin" />
            </div>
            <div className="tg-location-info">
              <div className="tg-location-title">{msg.locationName || 'Shared Location'}</div>
              <div className="tg-location-coords">{msg.coords || '41.2995° N, 69.2401° E'}</div>
            </div>
          </div>
        )}

        {msg.type === 'poll' && msg.poll && (
          <div className="tg-poll-card">
            <div className="tg-poll-header">
              <BarChart2 size={15} />
              <span>{msg.poll.anonymous ? 'Anonymous Poll' : 'Poll'}</span>
            </div>
            <div className="tg-poll-question">{msg.poll.question}</div>
            <div className="tg-poll-options">
              {(() => {
                const totalVotes = msg.poll.options.reduce(
                  (sum, o) => sum + o.votes.length,
                  0
                );
                const userVotedAny = msg.poll.options.some((o) =>
                  o.votes.includes('me')
                );
                return msg.poll.options.map((opt) => {
                  const isMine = opt.votes.includes('me');
                  const pct =
                    totalVotes > 0
                      ? Math.round((opt.votes.length / totalVotes) * 100)
                      : 0;
                  return (
                    <button
                      key={opt.id}
                      className={`tg-poll-option ${isMine ? 'voted' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        votePoll(chat.id, msg.id, opt.id);
                      }}
                    >
                      <div
                        className="tg-poll-fill"
                        style={{ width: userVotedAny ? `${pct}%` : '0%' }}
                      />
                      <div className="tg-poll-opt-row">
                        <span className="tg-poll-opt-text">
                          {isMine && <CheckCircle2 size={14} />}
                          {opt.text}
                        </span>
                        {userVotedAny && (
                          <span className="tg-poll-pct">{pct}%</span>
                        )}
                      </div>
                    </button>
                  );
                });
              })()}
            </div>
            <div className="tg-poll-footer">
              {msg.poll.options.reduce((sum, o) => sum + o.votes.length, 0)} votes
            </div>
          </div>
        )}

        {/* Reactions */}
        {reactionEntries.length > 0 && (
          <div className="tg-reactions-row">
            {reactionEntries.map(([emoji, users]) => (
              <button
                key={emoji}
                className={`tg-reaction-pill ${
                  users.includes('me') ? 'active' : ''
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleReaction(chat.id, msg.id, emoji);
                }}
              >
                <span>{emoji}</span>
                <span className="tg-reaction-count">{users.length}</span>
              </button>
            ))}
          </div>
        )}

        {/* Footer: views, edited, time, status */}
        <div className="tg-msg-footer">
          {isChannel && msg.views !== undefined && (
            <span className="tg-msg-views">
              <Eye size={12} /> {msg.views >= 1000 ? `${(msg.views / 1000).toFixed(1)}K` : msg.views}
            </span>
          )}
          {msg.edited && <span className="tg-msg-edited">edited</span>}
          <span className="tg-msg-time">{formatTime(msg.timestamp)}</span>
          {isOut && !isChannel && (
            <span className={`tg-msg-status ${msg.status === 'read' ? 'read' : ''}`}>
              {msg.status === 'read' ? <CheckCheck size={14} /> : <Check size={14} />}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
