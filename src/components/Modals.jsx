import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Video,
  VideoOff,
  Download,
  Lock,
  ChevronLeft,
  ChevronRight,
  Send,
  RotateCcw,
  Check,
} from 'lucide-react';
import { useTelegram } from '../context/TelegramContext';
import Avatar from './Avatar';
import { THEMES, WALLPAPERS, AVATAR_COLORS } from '../types';
import { formatDuration } from '../utils/format';

const STORY_BACKGROUNDS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #0f2027 0%, #2c5364 100%)',
];

export function PasscodeScreen() {
  const { isLocked, setIsLocked, settings } = useTelegram();
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  if (!isLocked) return null;

  const handleInput = (val) => {
    setError(false);
    setPin(val);
    if (val === settings.passcode) {
      setIsLocked(false);
      setPin('');
    } else if (val.length >= settings.passcode.length) {
      setError(true);
      setTimeout(() => setPin(''), 400);
    }
  };

  return (
    <div className="tg-lock-screen">
      <div className="tg-lock-box">
        <div className="tg-lock-icon">
          <Lock size={32} />
        </div>
        <h2>Telegram Locked</h2>
        <p>Enter your {settings.passcode.length}-digit passcode (default: 1234)</p>
        <input
          type="password"
          maxLength={6}
          autoFocus
          className={`tg-lock-input ${error ? 'error' : ''}`}
          value={pin}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="••••"
        />
        {error && <span className="tg-lock-err">Incorrect passcode</span>}
      </div>
    </div>
  );
}

export function StoryViewerModal() {
  const {
    stories,
    activeStoryId,
    setActiveStoryId,
    markStoryViewed,
    sendMessage,
    selectChat,
    chats,
  } = useTelegram();

  const [itemIdx, setItemIdx] = useState(0);
  const [replyText, setReplyText] = useState('');

  const story = stories.find((s) => s.id === activeStoryId);

  useEffect(() => {
    if (story) {
      setItemIdx(0);
      markStoryViewed(story.id);
    }
  }, [activeStoryId]);

  useEffect(() => {
    if (!story) return;
    const t = setTimeout(() => {
      if (itemIdx < story.items.length - 1) {
        setItemIdx((i) => i + 1);
      } else {
        const curIdx = stories.findIndex((s) => s.id === story.id);
        if (curIdx < stories.length - 1) {
          setActiveStoryId(stories[curIdx + 1].id);
        } else {
          setActiveStoryId(null);
        }
      }
    }, 5000);
    return () => clearTimeout(t);
  }, [story, itemIdx, stories]);

  if (!story) return null;
  const item = story.items[itemIdx] || story.items[0];
  if (!item) return null;

  const handleReply = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const target = chats.find((c) => c.id === story.userId);
    if (target) {
      sendMessage(target.id, {
        type: 'text',
        text: `💬 Replied to story: "${replyText.trim()}"`,
      });
      selectChat(target.id);
    }
    setReplyText('');
    setActiveStoryId(null);
  };

  return (
    <div className="tg-modal-backdrop dark" onClick={() => setActiveStoryId(null)}>
      <div className="tg-story-viewer" onClick={(e) => e.stopPropagation()}>
        <div className="tg-story-bars">
          {story.items.map((it, i) => (
            <div key={it.id} className="tg-story-bar-bg">
              <div
                className={`tg-story-bar-fill ${
                  i < itemIdx ? 'done' : i === itemIdx ? 'active' : ''
                }`}
              />
            </div>
          ))}
        </div>

        <div className="tg-story-top">
          <div className="tg-story-user">
            <Avatar name={story.userName} color={story.avatarColor} size={34} />
            <span>{story.userName}</span>
          </div>
          <button className="tg-icon-btn" onClick={() => setActiveStoryId(null)}>
            <X size={20} color="#fff" />
          </button>
        </div>

        <div
          className="tg-story-stage"
          style={{ background: item.bg || STORY_BACKGROUNDS[0] }}
        >
          {item.imageUrl && (
            <img src={item.imageUrl} alt="" className="tg-story-img" />
          )}
          {item.text && <div className="tg-story-caption">{item.text}</div>}

          <button
            className="tg-story-nav prev"
            onClick={() => setItemIdx((i) => Math.max(0, i - 1))}
          >
            <ChevronLeft size={24} />
          </button>
          <button
            className="tg-story-nav next"
            onClick={() => {
              if (itemIdx < story.items.length - 1) setItemIdx((i) => i + 1);
              else setActiveStoryId(null);
            }}
          >
            <ChevronRight size={24} />
          </button>
        </div>

        {story.userId !== 'me' && (
          <form className="tg-story-reply" onSubmit={handleReply}>
            <input
              type="text"
              placeholder={`Reply to ${story.userName}...`}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <button type="submit">
              <Send size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function Modals() {
  const {
    activeModal,
    modalData,
    closeModal,
    user,
    updateUser,
    settings,
    updateSettings,
    resetAllData,
    chats,
    sendMessage,
    forwardMessages,
    createChat,
    addStory,
    openModal,
  } = useTelegram();

  // Call state
  const [callSec, setCallSec] = useState(0);
  const [callMuted, setCallMuted] = useState(false);
  const [callVideo, setCallVideo] = useState(false);

  // Poll state
  const [pollQ, setPollQ] = useState('');
  const [pollOpts, setPollOpts] = useState(['', '']);
  const [pollMulti, setPollMulti] = useState(false);
  const [pollAnon, setPollAnon] = useState(false);

  // New chat/group/channel state
  const [newName, setNewName] = useState('');
  const [newUser, setNewUser] = useState('');
  const [newBio, setNewBio] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);

  // Story creator state
  const [storyText, setStoryText] = useState('');
  const [storyBg, setStoryBg] = useState(STORY_BACKGROUNDS[0]);
  const [storyImg, setStoryImg] = useState(null);

  // Settings tab
  const [settingsTab, setSettingsTab] = useState('general');

  // Forward search
  const [fwdSearch, setFwdSearch] = useState('');

  useEffect(() => {
    if (activeModal === 'call') {
      setCallSec(0);
      setCallMuted(false);
      setCallVideo(Boolean(modalData?.video));
      const t = setInterval(() => setCallSec((s) => s + 1), 1000);
      return () => clearInterval(t);
    }
  }, [activeModal, modalData]);

  if (!activeModal) return null;

  return (
    <div className="tg-modal-backdrop" onClick={closeModal}>
      {/* LIGHTBOX */}
      {activeModal === 'lightbox' && modalData && (
        <div className="tg-lightbox" onClick={(e) => e.stopPropagation()}>
          <div className="tg-lightbox-top">
            <span>{modalData.senderName}</span>
            <div>
              <a
                href={modalData.imageUrl}
                download="telegram-photo.png"
                className="tg-icon-btn"
              >
                <Download size={20} color="#fff" />
              </a>
              <button className="tg-icon-btn" onClick={closeModal}>
                <X size={22} color="#fff" />
              </button>
            </div>
          </div>
          <img src={modalData.imageUrl} alt="" className="tg-lightbox-img" />
          {modalData.caption && (
            <div className="tg-lightbox-caption">{modalData.caption}</div>
          )}
        </div>
      )}

      {/* CALL MODAL */}
      {activeModal === 'call' && modalData?.chat && (
        <div className="tg-modal tg-call-modal" onClick={(e) => e.stopPropagation()}>
          <div className="tg-call-bg" />
          <div className="tg-call-content">
            <Avatar
              name={modalData.chat.name}
              type={modalData.chat.type}
              color={modalData.chat.avatarColor}
              size={96}
            />
            <h3>{modalData.chat.name}</h3>
            <p className="tg-call-status">
              {callSec < 2 ? 'Ringing...' : formatDuration(callSec - 2)}
            </p>
            {callVideo && (
              <div className="tg-call-video-badge">Camera Active (Preview)</div>
            )}

            <div className="tg-call-controls">
              <button
                className={`tg-call-btn ${callMuted ? 'active' : ''}`}
                onClick={() => setCallMuted((v) => !v)}
                title="Mute"
              >
                {callMuted ? <MicOff size={22} /> : <Mic size={22} />}
              </button>
              <button
                className={`tg-call-btn ${callVideo ? 'active' : ''}`}
                onClick={() => setCallVideo((v) => !v)}
                title="Video"
              >
                {callVideo ? <Video size={22} /> : <VideoOff size={22} />}
              </button>
              <button className="tg-call-btn" title="Speaker">
                <Volume2 size={22} />
              </button>
              <button
                className="tg-call-btn end"
                onClick={closeModal}
                title="End Call"
              >
                <PhoneOff size={22} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POLL CREATOR */}
      {activeModal === 'poll-creator' && (
        <div className="tg-modal" onClick={(e) => e.stopPropagation()}>
          <div className="tg-modal-header">
            <h3>Create Poll</h3>
            <button className="tg-icon-btn" onClick={closeModal}>
              <X size={20} />
            </button>
          </div>
          <div className="tg-modal-body">
            <label className="tg-field-label">Question</label>
            <input
              type="text"
              className="tg-input"
              placeholder="Ask a question..."
              value={pollQ}
              onChange={(e) => setPollQ(e.target.value)}
            />

            <label className="tg-field-label" style={{ marginTop: 14 }}>
              Poll Options
            </label>
            <div className="tg-poll-creator-opts">
              {pollOpts.map((opt, idx) => (
                <div key={idx} className="tg-poll-creator-row">
                  <input
                    type="text"
                    className="tg-input"
                    placeholder={`Option ${idx + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const next = [...pollOpts];
                      next[idx] = e.target.value;
                      setPollOpts(next);
                    }}
                  />
                  {pollOpts.length > 2 && (
                    <button
                      className="tg-icon-btn sm"
                      onClick={() =>
                        setPollOpts(pollOpts.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
              {pollOpts.length < 6 && (
                <button
                  className="tg-btn-secondary"
                  onClick={() => setPollOpts([...pollOpts, ''])}
                >
                  <Plus size={16} /> Add Option
                </button>
              )}
            </div>

            <div className="tg-toggle-row">
              <span>Anonymous Voting</span>
              <input
                type="checkbox"
                checked={pollAnon}
                onChange={(e) => setPollAnon(e.target.checked)}
              />
            </div>
            <div className="tg-toggle-row">
              <span>Multiple Answers</span>
              <input
                type="checkbox"
                checked={pollMulti}
                onChange={(e) => setPollMulti(e.target.checked)}
              />
            </div>
          </div>
          <div className="tg-modal-footer">
            <button className="tg-btn-secondary" onClick={closeModal}>
              Cancel
            </button>
            <button
              className="tg-btn-primary"
              disabled={
                !pollQ.trim() || pollOpts.filter((o) => o.trim()).length < 2
              }
              onClick={() => {
                sendMessage(modalData.chatId, {
                  type: 'poll',
                  poll: {
                    question: pollQ.trim(),
                    anonymous: pollAnon,
                    multiple: pollMulti,
                    options: pollOpts
                      .filter((o) => o.trim())
                      .map((o, i) => ({
                        id: `opt-${Date.now()}-${i}`,
                        text: o.trim(),
                        votes: [],
                      })),
                  },
                });
                setPollQ('');
                setPollOpts(['', '']);
                closeModal();
              }}
            >
              Create Poll
            </button>
          </div>
        </div>
      )}

      {/* FORWARD MODAL */}
      {activeModal === 'forward' && modalData?.msgs && (
        <div className="tg-modal" onClick={(e) => e.stopPropagation()}>
          <div className="tg-modal-header">
            <h3>Forward to...</h3>
            <button className="tg-icon-btn" onClick={closeModal}>
              <X size={20} />
            </button>
          </div>
          <div className="tg-modal-body">
            <input
              type="text"
              className="tg-input"
              placeholder="Search chat..."
              value={fwdSearch}
              onChange={(e) => setFwdSearch(e.target.value)}
            />
            <div className="tg-fwd-list">
              {chats
                .filter((c) =>
                  c.name.toLowerCase().includes(fwdSearch.toLowerCase())
                )
                .map((c) => (
                  <button
                    key={c.id}
                    className="tg-fwd-item"
                    onClick={() => {
                      forwardMessages(c.id, modalData.msgs);
                      closeModal();
                    }}
                  >
                    <Avatar
                      name={c.name}
                      type={c.type}
                      color={c.avatarColor}
                      size={40}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* NEW CHAT / GROUP / CHANNEL */}
      {(activeModal === 'new-chat' ||
        activeModal === 'new-group' ||
        activeModal === 'new-channel') && (
        <div className="tg-modal" onClick={(e) => e.stopPropagation()}>
          <div className="tg-modal-header">
            <h3>
              {activeModal === 'new-group'
                ? 'New Group'
                : activeModal === 'new-channel'
                ? 'New Channel'
                : 'New Contact / Chat'}
            </h3>
            <button className="tg-icon-btn" onClick={closeModal}>
              <X size={20} />
            </button>
          </div>
          <div className="tg-modal-body">
            <label className="tg-field-label">
              {activeModal === 'new-chat' ? 'Contact Name' : 'Title'}
            </label>
            <input
              type="text"
              className="tg-input"
              placeholder={
                activeModal === 'new-group'
                  ? 'e.g. React Developers'
                  : activeModal === 'new-channel'
                  ? 'e.g. Daily Tech News'
                  : 'e.g. Sardorbek'
              }
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />

            <label className="tg-field-label" style={{ marginTop: 12 }}>
              Username (optional)
            </label>
            <input
              type="text"
              className="tg-input"
              placeholder="@username"
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
            />

            <label className="tg-field-label" style={{ marginTop: 12 }}>
              Bio / Description
            </label>
            <input
              type="text"
              className="tg-input"
              placeholder="Short description..."
              value={newBio}
              onChange={(e) => setNewBio(e.target.value)}
            />

            {activeModal === 'new-group' && (
              <div style={{ marginTop: 14 }}>
                <label className="tg-field-label">Add Members</label>
                <div className="tg-fwd-list">
                  {chats
                    .filter((c) => c.type === 'private')
                    .map((c) => {
                      const checked = selectedMembers.some((m) => m.id === c.id);
                      return (
                        <button
                          key={c.id}
                          className="tg-fwd-item"
                          onClick={() =>
                            setSelectedMembers((prev) =>
                              checked
                                ? prev.filter((m) => m.id !== c.id)
                                : [
                                    ...prev,
                                    {
                                      id: c.id,
                                      name: c.name,
                                      role: 'Member',
                                      online: c.online,
                                      avatarColor: c.avatarColor,
                                    },
                                  ]
                            )
                          }
                        >
                          <Avatar name={c.name} color={c.avatarColor} size={36} />
                          <span style={{ flex: 1, textAlign: 'left' }}>{c.name}</span>
                          {checked && <Check size={18} color="var(--accent)" />}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
          <div className="tg-modal-footer">
            <button className="tg-btn-secondary" onClick={closeModal}>
              Cancel
            </button>
            <button
              className="tg-btn-primary"
              disabled={!newName.trim()}
              onClick={() => {
                createChat({
                  type:
                    activeModal === 'new-group'
                      ? 'group'
                      : activeModal === 'new-channel'
                      ? 'channel'
                      : 'private',
                  name: newName,
                  username: newUser.replace(/^@/, ''),
                  bio: newBio,
                  members: selectedMembers,
                });
                setNewName('');
                setNewUser('');
                setNewBio('');
                setSelectedMembers([]);
              }}
            >
              Create
            </button>
          </div>
        </div>
      )}

      {/* ADD STORY */}
      {activeModal === 'add-story' && (
        <div className="tg-modal" onClick={(e) => e.stopPropagation()}>
          <div className="tg-modal-header">
            <h3>Post a Story</h3>
            <button className="tg-icon-btn" onClick={closeModal}>
              <X size={20} />
            </button>
          </div>
          <div className="tg-modal-body">
            <div
              className="tg-story-preview"
              style={{ background: storyBg }}
            >
              {storyImg && <img src={storyImg} alt="" />}
              <span>{storyText || 'Your story text...'}</span>
            </div>

            <div className="tg-bg-swatches">
              {STORY_BACKGROUNDS.map((bg) => (
                <button
                  key={bg}
                  className={`tg-swatch ${storyBg === bg ? 'active' : ''}`}
                  style={{ background: bg }}
                  onClick={() => setStoryBg(bg)}
                />
              ))}
            </div>

            <input
              type="text"
              className="tg-input"
              placeholder="Write a caption..."
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
            />

            <label className="tg-btn-secondary" style={{ marginTop: 10, display: 'inline-flex' }}>
              Upload Photo
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => setStoryImg(r.result);
                  r.readAsDataURL(f);
                }}
              />
            </label>
          </div>
          <div className="tg-modal-footer">
            <button className="tg-btn-secondary" onClick={closeModal}>
              Cancel
            </button>
            <button
              className="tg-btn-primary"
              disabled={!storyText.trim() && !storyImg}
              onClick={() => {
                addStory({ text: storyText.trim(), bg: storyBg, imageUrl: storyImg });
                setStoryText('');
                setStoryImg(null);
              }}
            >
              Share Story
            </button>
          </div>
        </div>
      )}

      {/* CALLS HISTORY */}
      {activeModal === 'calls' && (
        <div className="tg-modal" onClick={(e) => e.stopPropagation()}>
          <div className="tg-modal-header">
            <h3>Recent Calls</h3>
            <button className="tg-icon-btn" onClick={closeModal}>
              <X size={20} />
            </button>
          </div>
          <div className="tg-modal-body">
            <div className="tg-fwd-list">
              {chats
                .filter((c) => c.type === 'private')
                .map((c) => (
                  <div key={c.id} className="tg-call-hist-row">
                    <Avatar name={c.name} color={c.avatarColor} size={42} online={c.online} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        Outgoing · Yesterday
                      </div>
                    </div>
                    <button
                      className="tg-icon-btn"
                      onClick={() => openModal('call', { chat: c, video: false })}
                    >
                      <Phone size={18} color="var(--accent)" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {activeModal === 'settings' && (
        <div className="tg-modal wide" onClick={(e) => e.stopPropagation()}>
          <div className="tg-modal-header">
            <h3>Settings</h3>
            <button className="tg-icon-btn" onClick={closeModal}>
              <X size={20} />
            </button>
          </div>

          <div className="tg-settings-tabs">
            <button
              className={settingsTab === 'general' ? 'active' : ''}
              onClick={() => setSettingsTab('general')}
            >
              Appearance
            </button>
            <button
              className={settingsTab === 'profile' ? 'active' : ''}
              onClick={() => setSettingsTab('profile')}
            >
              Edit Profile
            </button>
            <button
              className={settingsTab === 'privacy' ? 'active' : ''}
              onClick={() => setSettingsTab('privacy')}
            >
              Privacy & Chat
            </button>
          </div>

          <div className="tg-modal-body">
            {settingsTab === 'general' && (
              <>
                <label className="tg-field-label">Color Theme</label>
                <div className="tg-theme-grid">
                  {Object.values(THEMES).map((t) => (
                    <button
                      key={t.id}
                      className={`tg-theme-card ${
                        settings.theme === t.id ? 'active' : ''
                      }`}
                      onClick={() => updateSettings({ theme: t.id })}
                    >
                      <span
                        className="tg-theme-dot"
                        style={{ background: t.vars['--accent'] }}
                      />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>

                <label className="tg-field-label" style={{ marginTop: 16 }}>
                  Chat Wallpaper
                </label>
                <div className="tg-wp-grid">
                  {WALLPAPERS.map((wp) => (
                    <button
                      key={wp.id}
                      className={`tg-wp-card ${
                        settings.wallpaper === wp.id ? 'active' : ''
                      }`}
                      style={wp.style}
                      onClick={() => updateSettings({ wallpaper: wp.id })}
                    >
                      <span>{wp.name}</span>
                    </button>
                  ))}
                </div>

                <div className="tg-range-row" style={{ marginTop: 16 }}>
                  <span>Message Font Size: {settings.fontSize}px</span>
                  <input
                    type="range"
                    min="13"
                    max="19"
                    value={settings.fontSize}
                    onChange={(e) =>
                      updateSettings({ fontSize: Number(e.target.value) })
                    }
                  />
                </div>
              </>
            )}

            {settingsTab === 'profile' && (
              <>
                <div className="tg-profile-edit-top">
                  <Avatar
                    name={user.name}
                    color={user.avatarColor}
                    imageUrl={user.avatarUrl}
                    size={68}
                  />
                  <label className="tg-btn-secondary">
                    Change Photo
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => updateUser({ avatarUrl: r.result });
                        r.readAsDataURL(f);
                      }}
                    />
                  </label>
                </div>

                <label className="tg-field-label">Full Name</label>
                <input
                  type="text"
                  className="tg-input"
                  value={user.name}
                  onChange={(e) => updateUser({ name: e.target.value })}
                />

                <label className="tg-field-label" style={{ marginTop: 12 }}>
                  Username
                </label>
                <input
                  type="text"
                  className="tg-input"
                  value={user.username}
                  onChange={(e) => updateUser({ username: e.target.value })}
                />

                <label className="tg-field-label" style={{ marginTop: 12 }}>
                  Bio
                </label>
                <input
                  type="text"
                  className="tg-input"
                  value={user.bio}
                  onChange={(e) => updateUser({ bio: e.target.value })}
                />

                <label className="tg-field-label" style={{ marginTop: 12 }}>
                  Avatar Color
                </label>
                <div className="tg-bg-swatches">
                  {AVATAR_COLORS.map((col) => (
                    <button
                      key={col}
                      className={`tg-swatch ${
                        user.avatarColor === col ? 'active' : ''
                      }`}
                      style={{ background: col }}
                      onClick={() => updateUser({ avatarColor: col, avatarUrl: null })}
                    />
                  ))}
                </div>
              </>
            )}

            {settingsTab === 'privacy' && (
              <>
                <div className="tg-toggle-row">
                  <span>Sound Effects</span>
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) =>
                      updateSettings({ soundEnabled: e.target.checked })
                    }
                  />
                </div>
                <div className="tg-toggle-row">
                  <span>Send Message with Enter</span>
                  <input
                    type="checkbox"
                    checked={settings.sendByEnter}
                    onChange={(e) =>
                      updateSettings({ sendByEnter: e.target.checked })
                    }
                  />
                </div>
                <div className="tg-toggle-row">
                  <span>Enable 4-Digit Passcode Lock</span>
                  <input
                    type="checkbox"
                    checked={settings.passcodeEnabled}
                    onChange={(e) =>
                      updateSettings({ passcodeEnabled: e.target.checked })
                    }
                  />
                </div>

                {settings.passcodeEnabled && (
                  <div style={{ marginTop: 10 }}>
                    <label className="tg-field-label">Passcode PIN</label>
                    <input
                      type="text"
                      maxLength={6}
                      className="tg-input"
                      value={settings.passcode}
                      onChange={(e) =>
                        updateSettings({ passcode: e.target.value || '1234' })
                      }
                    />
                  </div>
                )}

                <div style={{ marginTop: 22 }}>
                  <button className="tg-danger-btn" onClick={resetAllData}>
                    <RotateCcw size={16} />
                    <span>Reset All Demo Data</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
