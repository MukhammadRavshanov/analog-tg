import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Search,
  Phone,
  Video,
  PanelRight,
  MoreVertical,
  Pin,
  X,
  ChevronUp,
  ChevronDown,
  Paperclip,
  Smile,
  Mic,
  Send,
  Image as ImageIcon,
  FileText,
  BarChart2,
  MapPin,
  Trash2,
  Forward,
  Reply,
  Copy,
  Edit3,
  CheckSquare,
  ArrowDown,
  VolumeX,
  StopCircle,
} from 'lucide-react';
import { useTelegram } from '../context/TelegramContext';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';
import {
  WALLPAPERS,
  REACTION_EMOJIS,
  EMOJI_CATEGORIES,
  STICKERS,
  GIF_ITEMS,
} from '../types';
import { formatDateDivider, formatDuration, getMessagePreview } from '../utils/format';

export default function ChatWindow() {
  const {
    chats,
    activeChat,
    selectChat,
    typingChats,
    settings,
    showInfoPanel,
    setShowInfoPanel,
    replyTo,
    setReplyTo,
    editingMsg,
    setEditingMsg,
    selectedMsgs,
    toggleSelectMsg,
    clearSelectedMsgs,
    sendMessage,
    editMessage,
    deleteMessages,
    toggleReaction,
    togglePinMessage,
    toggleMuteChat,
    updateDraft,
    jumpToMessage,
    openModal,
  } = useTelegram();

  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [emojiTab, setEmojiTab] = useState('emoji'); // emoji | stickers | gifs
  const [showAttach, setShowAttach] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [msgCtx, setMsgCtx] = useState(null);

  // In-chat search
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [matchIdx, setMatchIdx] = useState(0);

  // Voice recording
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const mediaRecRef = useRef(null);
  const chunksRef = useRef([]);
  const recTimerRef = useRef(null);

  // Scroll & refs
  const listRef = useRef(null);
  const bottomRef = useRef(null);
  const photoInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  // Sync draft / editing message into input
  useEffect(() => {
    if (editingMsg) {
      setText(editingMsg.text || '');
      inputRef.current?.focus();
    } else if (activeChat) {
      setText(activeChat.draft || '');
    }
  }, [activeChat?.id, editingMsg]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.id, activeChat?.messages?.length]);

  useEffect(() => {
    return () => {
      if (recTimerRef.current) clearInterval(recTimerRef.current);
    };
  }, []);

  const searchMatches = useMemo(() => {
    if (!activeChat || !chatSearch.trim()) return [];
    const q = chatSearch.toLowerCase();
    return activeChat.messages
      .filter((m) => (m.text || '').toLowerCase().includes(q))
      .map((m) => m.id);
  }, [activeChat, chatSearch]);

  const wallpaperStyle = useMemo(() => {
    const wp = WALLPAPERS.find((w) => w.id === settings.wallpaper) || WALLPAPERS[0];
    return wp.style;
  }, [settings.wallpaper]);

  if (!activeChat) {
    return (
      <main className="tg-chat-empty">
        <div className="tg-empty-pill">Select a chat to start messaging</div>
      </main>
    );
  }

  const pinnedMsg = activeChat.pinnedMessageId
    ? activeChat.messages.find((m) => m.id === activeChat.pinnedMessageId)
    : null;

  const isTyping = typingChats[activeChat.id];

  const getSubtitle = () => {
    if (isTyping) return <span className="tg-typing-text">{isTyping}</span>;
    if (activeChat.type === 'saved') return 'cloud storage';
    if (activeChat.type === 'bot') return 'bot';
    if (activeChat.type === 'channel') {
      return `${(activeChat.subscribers || 1).toLocaleString()} subscribers`;
    }
    if (activeChat.type === 'group') {
      const onlineCount = activeChat.members?.filter((m) => m.online).length || 1;
      return `${activeChat.members?.length || 1} members, ${onlineCount} online`;
    }
    return activeChat.online ? 'online' : activeChat.lastSeen || 'last seen recently';
  };

  const handleTextChange = (val) => {
    setText(val);
    if (!editingMsg) {
      updateDraft(activeChat.id, val);
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (editingMsg) {
      editMessage(activeChat.id, editingMsg.id, trimmed);
      setText('');
      return;
    }

    sendMessage(activeChat.id, { type: 'text', text: trimmed });
    setText('');
    setShowEmoji(false);
  };

  const handleKeyDown = (e) => {
    if (settings.sendByEnter && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    } else if (!settings.sendByEnter && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      sendMessage(activeChat.id, {
        type: 'photo',
        imageUrl: reader.result,
        text: text.trim(),
      });
      setText('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    setShowAttach(false);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      sendMessage(activeChat.id, {
        type: 'file',
        fileName: file.name,
        fileSize: file.size,
        fileUrl: reader.result,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    setShowAttach(false);
  };

  const startRecording = async () => {
    setRecording(true);
    setRecSeconds(0);
    chunksRef.current = [];
    recTimerRef.current = setInterval(() => {
      setRecSeconds((s) => s + 1);
    }, 1000);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.start();
      mediaRecRef.current = { mr, stream };
    } catch {
      // Fallback to simulated waveform voice recording if mic permission is denied/unavailable
      mediaRecRef.current = null;
    }
  };

  const cancelRecording = () => {
    clearInterval(recTimerRef.current);
    if (mediaRecRef.current) {
      mediaRecRef.current.mr.stop();
      mediaRecRef.current.stream.getTracks().forEach((t) => t.stop());
    }
    setRecording(false);
    setRecSeconds(0);
  };

  const finishRecording = () => {
    clearInterval(recTimerRef.current);
    const dur = Math.max(1, recSeconds);
    const waveform = Array.from({ length: 24 }, () => Math.floor(20 + Math.random() * 75));

    if (mediaRecRef.current) {
      const { mr, stream } = mediaRecRef.current;
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(blob);
        sendMessage(activeChat.id, {
          type: 'voice',
          duration: dur,
          waveform,
          audioUrl,
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.stop();
    } else {
      sendMessage(activeChat.id, {
        type: 'voice',
        duration: dur,
        waveform,
      });
    }
    setRecording(false);
    setRecSeconds(0);
  };

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distFromBottom > 260);
  };

  const navigateMatch = (dir) => {
    if (searchMatches.length === 0) return;
    const next = (matchIdx + dir + searchMatches.length) % searchMatches.length;
    setMatchIdx(next);
    jumpToMessage(searchMatches[next]);
  };

  return (
    <main
      className={`tg-chat-window ${!activeChat ? 'hide-on-mobile' : ''}`}
      onClick={() => {
        if (msgCtx) setMsgCtx(null);
        if (showHeaderMenu) setShowHeaderMenu(false);
        if (showAttach) setShowAttach(false);
      }}
    >
      {/* Chat Header */}
      <header className="tg-chat-header">
        <div className="tg-chat-header-left">
          <button
            className="tg-icon-btn tg-mobile-back"
            onClick={() => selectChat(null)}
            title="Back"
          >
            <ArrowLeft size={21} />
          </button>

          <div
            className="tg-chat-header-profile"
            onClick={() => setShowInfoPanel((v) => !v)}
          >
            <Avatar
              name={activeChat.name}
              type={activeChat.type}
              color={activeChat.avatarColor}
              imageUrl={activeChat.avatarUrl}
              size={40}
              online={activeChat.online}
              verified={activeChat.verified}
            />
            <div className="tg-chat-header-text">
              <div className="tg-chat-header-title">{activeChat.name}</div>
              <div className="tg-chat-header-sub">{getSubtitle()}</div>
            </div>
          </div>
        </div>

        <div className="tg-chat-header-actions">
          <button
            className="tg-icon-btn"
            onClick={() => {
              setSearchOpen((v) => !v);
              setChatSearch('');
            }}
            title="Search in chat"
          >
            <Search size={20} />
          </button>

          {(activeChat.type === 'private' || activeChat.type === 'group') && (
            <>
              <button
                className="tg-icon-btn"
                onClick={() => openModal('call', { chat: activeChat, video: false })}
                title="Voice Call"
              >
                <Phone size={20} />
              </button>
              <button
                className="tg-icon-btn hide-xs"
                onClick={() => openModal('call', { chat: activeChat, video: true })}
                title="Video Call"
              >
                <Video size={20} />
              </button>
            </>
          )}

          <button
            className={`tg-icon-btn ${showInfoPanel ? 'active' : ''}`}
            onClick={() => setShowInfoPanel((v) => !v)}
            title="Chat Info"
          >
            <PanelRight size={20} />
          </button>

          <div className="tg-rel" onClick={(e) => e.stopPropagation()}>
            <button
              className="tg-icon-btn"
              onClick={() => setShowHeaderMenu((v) => !v)}
              title="More"
            >
              <MoreVertical size={20} />
            </button>
            {showHeaderMenu && (
              <div className="tg-dropdown-menu right">
                <button
                  onClick={() => {
                    toggleMuteChat(activeChat.id);
                    setShowHeaderMenu(false);
                  }}
                >
                  <VolumeX size={16} />
                  <span>{activeChat.muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  onClick={() => {
                    setShowInfoPanel(true);
                    setShowHeaderMenu(false);
                  }}
                >
                  <PanelRight size={16} />
                  <span>View Info</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* In-Chat Search Bar */}
      {searchOpen && (
        <div className="tg-inchat-search">
          <Search size={16} />
          <input
            type="text"
            autoFocus
            placeholder="Search messages in this chat..."
            value={chatSearch}
            onChange={(e) => {
              setChatSearch(e.target.value);
              setMatchIdx(0);
            }}
          />
          {chatSearch && (
            <span className="tg-search-count">
              {searchMatches.length > 0
                ? `${matchIdx + 1} of ${searchMatches.length}`
                : '0 results'}
            </span>
          )}
          <button
            className="tg-icon-btn sm"
            onClick={() => navigateMatch(-1)}
            disabled={searchMatches.length === 0}
          >
            <ChevronUp size={17} />
          </button>
          <button
            className="tg-icon-btn sm"
            onClick={() => navigateMatch(1)}
            disabled={searchMatches.length === 0}
          >
            <ChevronDown size={17} />
          </button>
          <button
            className="tg-icon-btn sm"
            onClick={() => {
              setSearchOpen(false);
              setChatSearch('');
            }}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Pinned Message Banner */}
      {pinnedMsg && (
        <div
          className="tg-pinned-banner"
          onClick={() => jumpToMessage(pinnedMsg.id)}
        >
          <div className="tg-pinned-bar" />
          <div className="tg-pinned-content">
            <div className="tg-pinned-label">
              <Pin size={12} /> Pinned Message
            </div>
            <div className="tg-pinned-text">{getMessagePreview(pinnedMsg)}</div>
          </div>
          <button
            className="tg-icon-btn sm"
            onClick={(e) => {
              e.stopPropagation();
              togglePinMessage(activeChat.id, pinnedMsg.id);
            }}
            title="Unpin"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div
        className="tg-messages-area"
        style={wallpaperStyle}
        ref={listRef}
        onScroll={handleScroll}
      >
        <div className="tg-messages-inner">
          {activeChat.messages.map((msg, idx) => {
            const prev = activeChat.messages[idx - 1];
            const showDate =
              !prev ||
              new Date(prev.timestamp).toDateString() !==
                new Date(msg.timestamp).toDateString();

            return (
              <React.Fragment key={msg.id}>
                {showDate && (
                  <div className="tg-date-divider">
                    <span>{formatDateDivider(msg.timestamp)}</span>
                  </div>
                )}
                <MessageBubble
                  msg={msg}
                  chat={activeChat}
                  onContextMenu={(e, m) =>
                    setMsgCtx({ x: e.clientX, y: e.clientY, msg: m })
                  }
                />
              </React.Fragment>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {showScrollBtn && (
          <button
            className="tg-scroll-bottom-btn"
            onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' })}
            title="Scroll to bottom"
          >
            <ArrowDown size={20} />
          </button>
        )}
      </div>

      {/* Multi-Select Bar OR Composer */}
      {selectedMsgs.length > 0 ? (
        <div className="tg-multiselect-bar">
          <div className="tg-multiselect-left">
            <button className="tg-icon-btn" onClick={clearSelectedMsgs}>
              <X size={20} />
            </button>
            <span>{selectedMsgs.length} selected</span>
          </div>
          <div className="tg-multiselect-actions">
            <button
              className="tg-action-pill"
              onClick={() => {
                const msgs = activeChat.messages.filter((m) =>
                  selectedMsgs.includes(m.id)
                );
                openModal('forward', { msgs });
              }}
            >
              <Forward size={16} />
              <span>Forward</span>
            </button>
            <button
              className="tg-action-pill danger"
              onClick={() => deleteMessages(activeChat.id, selectedMsgs)}
            >
              <Trash2 size={16} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="tg-composer-wrap">
          {/* Reply or Edit Preview */}
          {(replyTo || editingMsg) && (
            <div className="tg-reply-bar">
              <div className="tg-reply-bar-icon">
                {editingMsg ? <Edit3 size={18} /> : <Reply size={18} />}
              </div>
              <div className="tg-reply-bar-info">
                <div className="tg-reply-bar-title">
                  {editingMsg
                    ? 'Edit Message'
                    : `Reply to ${replyTo.senderName}`}
                </div>
                <div className="tg-reply-bar-text">
                  {editingMsg
                    ? editingMsg.text
                    : getMessagePreview(replyTo)}
                </div>
              </div>
              <button
                className="tg-icon-btn sm"
                onClick={() => {
                  setReplyTo(null);
                  setEditingMsg(null);
                  if (editingMsg) setText(activeChat.draft || '');
                }}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* Emoji / Stickers / GIFs Picker */}
          {showEmoji && (
            <div className="tg-emoji-picker" onClick={(e) => e.stopPropagation()}>
              <div className="tg-emoji-tabs">
                <button
                  className={emojiTab === 'emoji' ? 'active' : ''}
                  onClick={() => setEmojiTab('emoji')}
                >
                  Emoji
                </button>
                <button
                  className={emojiTab === 'stickers' ? 'active' : ''}
                  onClick={() => setEmojiTab('stickers')}
                >
                  Stickers
                </button>
                <button
                  className={emojiTab === 'gifs' ? 'active' : ''}
                  onClick={() => setEmojiTab('gifs')}
                >
                  GIFs
                </button>
              </div>

              <div className="tg-emoji-body">
                {emojiTab === 'emoji' &&
                  EMOJI_CATEGORIES.map((cat) => (
                    <div key={cat.name} className="tg-emoji-cat">
                      <div className="tg-emoji-cat-title">{cat.name}</div>
                      <div className="tg-emoji-grid">
                        {cat.emojis.map((em) => (
                          <button
                            key={em}
                            className="tg-emoji-btn"
                            onClick={() => handleTextChange(text + em)}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                {emojiTab === 'stickers' && (
                  <div className="tg-stickers-grid">
                    {STICKERS.map((stk) => (
                      <button
                        key={stk.id}
                        className="tg-sticker-item"
                        style={{ background: stk.bg }}
                        onClick={() => {
                          sendMessage(activeChat.id, {
                            type: 'sticker',
                            emoji: stk.emoji,
                            label: stk.label,
                            bg: stk.bg,
                          });
                          setShowEmoji(false);
                        }}
                      >
                        <span>{stk.emoji}</span>
                        <small>{stk.label}</small>
                      </button>
                    ))}
                  </div>
                )}

                {emojiTab === 'gifs' && (
                  <div className="tg-gifs-grid">
                    {GIF_ITEMS.map((g) => (
                      <button
                        key={g.id}
                        className="tg-gif-item"
                        style={{ background: g.color }}
                        onClick={() => {
                          sendMessage(activeChat.id, {
                            type: 'gif',
                            title: g.title,
                            emoji: g.emoji,
                            caption: g.caption,
                            color: g.color,
                          });
                          setShowEmoji(false);
                        }}
                      >
                        <span className="tg-gif-item-em">{g.emoji}</span>
                        <span className="tg-gif-item-cap">{g.caption}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Composer Row */}
          {recording ? (
            <div className="tg-composer tg-recording-bar">
              <div className="tg-rec-left">
                <span className="tg-rec-dot" />
                <span className="tg-rec-time">{formatDuration(recSeconds)}</span>
                <span className="tg-rec-hint">Recording voice message...</span>
              </div>
              <div className="tg-rec-actions">
                <button
                  className="tg-icon-btn danger"
                  onClick={cancelRecording}
                  title="Cancel"
                >
                  <Trash2 size={20} />
                </button>
                <button
                  className="tg-send-btn"
                  onClick={finishRecording}
                  title="Send Voice"
                >
                  <Send size={19} />
                </button>
              </div>
            </div>
          ) : (
            <div className="tg-composer">
              {/* Attach Menu */}
              <div className="tg-rel" onClick={(e) => e.stopPropagation()}>
                <button
                  className="tg-icon-btn"
                  onClick={() => setShowAttach((v) => !v)}
                  title="Attach"
                >
                  <Paperclip size={21} />
                </button>
                {showAttach && (
                  <div className="tg-attach-menu">
                    <button onClick={() => photoInputRef.current?.click()}>
                      <ImageIcon size={18} color="#3390ec" />
                      <span>Photo or Image</span>
                    </button>
                    <button onClick={() => fileInputRef.current?.click()}>
                      <FileText size={18} color="#8b5cf6" />
                      <span>File / Document</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowAttach(false);
                        openModal('poll-creator', { chatId: activeChat.id });
                      }}
                    >
                      <BarChart2 size={18} color="#f59e0b" />
                      <span>Create Poll</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowAttach(false);
                        sendMessage(activeChat.id, {
                          type: 'location',
                          locationName: 'Tashkent, Uzbekistan',
                          coords: '41.2995° N, 69.2401° E',
                        });
                      }}
                    >
                      <MapPin size={18} color="#10b981" />
                      <span>Share Location</span>
                    </button>
                  </div>
                )}
              </div>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handlePhotoUpload}
              />
              <input
                ref={fileInputRef}
                type="file"
                hidden
                onChange={handleFileUpload}
              />

              <textarea
                ref={inputRef}
                rows={1}
                className="tg-composer-input"
                placeholder={
                  activeChat.type === 'channel'
                    ? 'Broadcast a post...'
                    : 'Message'
                }
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                onKeyDown={handleKeyDown}
              />

              <button
                className={`tg-icon-btn ${showEmoji ? 'active' : ''}`}
                onClick={() => setShowEmoji((v) => !v)}
                title="Emoji, Stickers & GIFs"
              >
                <Smile size={22} />
              </button>

              {text.trim() ? (
                <button
                  className="tg-send-btn"
                  onClick={handleSend}
                  title="Send"
                >
                  <Send size={19} />
                </button>
              ) : (
                <button
                  className="tg-icon-btn"
                  onClick={startRecording}
                  title="Record Voice Message"
                >
                  <Mic size={22} />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Message Context Menu */}
      {msgCtx && (
        <div
          className="tg-msg-ctx-wrap"
          style={{
            top: Math.min(msgCtx.y, window.innerHeight - 290),
            left: Math.min(msgCtx.x, window.innerWidth - 240),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="tg-ctx-reactions">
            {REACTION_EMOJIS.slice(0, 7).map((em) => (
              <button
                key={em}
                onClick={() => {
                  toggleReaction(activeChat.id, msgCtx.msg.id, em);
                  setMsgCtx(null);
                }}
              >
                {em}
              </button>
            ))}
          </div>
          <div className="tg-context-menu static">
            <button
              onClick={() => {
                setReplyTo(msgCtx.msg);
                setMsgCtx(null);
                inputRef.current?.focus();
              }}
            >
              <Reply size={16} />
              <span>Reply</span>
            </button>
            {msgCtx.msg.text && (
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(msgCtx.msg.text);
                  setMsgCtx(null);
                }}
              >
                <Copy size={16} />
                <span>Copy Text</span>
              </button>
            )}
            {msgCtx.msg.senderId === 'me' && msgCtx.msg.type === 'text' && (
              <button
                onClick={() => {
                  setEditingMsg(msgCtx.msg);
                  setMsgCtx(null);
                }}
              >
                <Edit3 size={16} />
                <span>Edit</span>
              </button>
            )}
            <button
              onClick={() => {
                togglePinMessage(activeChat.id, msgCtx.msg.id);
                setMsgCtx(null);
              }}
            >
              <Pin size={16} />
              <span>
                {activeChat.pinnedMessageId === msgCtx.msg.id ? 'Unpin' : 'Pin'}
              </span>
            </button>
            <button
              onClick={() => {
                openModal('forward', { msgs: [msgCtx.msg] });
                setMsgCtx(null);
              }}
            >
              <Forward size={16} />
              <span>Forward</span>
            </button>
            <button
              onClick={() => {
                toggleSelectMsg(msgCtx.msg.id);
                setMsgCtx(null);
              }}
            >
              <CheckSquare size={16} />
              <span>Select</span>
            </button>
            <button
              className="danger"
              onClick={() => {
                deleteMessages(activeChat.id, [msgCtx.msg.id]);
                setMsgCtx(null);
              }}
            >
              <Trash2 size={16} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
