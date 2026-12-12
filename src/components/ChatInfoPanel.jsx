import React, { useState, useMemo } from 'react';
import {
  X,
  Bell,
  BellOff,
  Phone,
  Video,
  AtSign,
  Info,
  Image as ImageIcon,
  FileText,
  Link2,
  Mic,
  Users,
  Trash2,
} from 'lucide-react';
import { useTelegram } from '../context/TelegramContext';
import Avatar from './Avatar';
import { formatDuration, formatBytes } from '../utils/format';

export default function ChatInfoPanel() {
  const {
    activeChat,
    showInfoPanel,
    setShowInfoPanel,
    toggleMuteChat,
    deleteChat,
    openModal,
  } = useTelegram();

  const [tab, setTab] = useState('media'); // media | files | links | voice

  const shared = useMemo(() => {
    if (!activeChat) return { media: [], files: [], links: [], voice: [] };
    const media = [];
    const files = [];
    const links = [];
    const voice = [];
    const urlRegex = /https?:\/\/[^\s]+/g;

    activeChat.messages.forEach((m) => {
      if (m.type === 'photo' && m.imageUrl) media.push(m);
      if (m.type === 'file') files.push(m);
      if (m.type === 'voice') voice.push(m);
      if (m.text) {
        const matches = m.text.match(urlRegex);
        if (matches) {
          matches.forEach((url) => links.push({ id: `${m.id}-${url}`, url, sender: m.senderName }));
        }
      }
    });
    return { media, files, links, voice };
  }, [activeChat]);

  if (!showInfoPanel || !activeChat) return null;

  return (
    <aside className="tg-info-panel">
      <div className="tg-info-header">
        <span>
          {activeChat.type === 'group'
            ? 'Group Info'
            : activeChat.type === 'channel'
            ? 'Channel Info'
            : 'User Info'}
        </span>
        <button className="tg-icon-btn" onClick={() => setShowInfoPanel(false)}>
          <X size={20} />
        </button>
      </div>

      <div className="tg-info-scroll">
        <div className="tg-info-hero">
          <Avatar
            name={activeChat.name}
            type={activeChat.type}
            color={activeChat.avatarColor}
            imageUrl={activeChat.avatarUrl}
            size={84}
            online={activeChat.online}
            verified={activeChat.verified}
          />
          <h3>{activeChat.name}</h3>
          <p className="tg-info-status">
            {activeChat.type === 'channel'
              ? `${(activeChat.subscribers || 1).toLocaleString()} subscribers`
              : activeChat.type === 'group'
              ? `${activeChat.members?.length || 1} members`
              : activeChat.online
              ? 'online'
              : activeChat.lastSeen || 'last seen recently'}
          </p>

          {(activeChat.type === 'private' || activeChat.type === 'group') && (
            <div className="tg-info-quick-btns">
              <button
                onClick={() => openModal('call', { chat: activeChat, video: false })}
              >
                <Phone size={18} />
                <span>Call</span>
              </button>
              <button
                onClick={() => openModal('call', { chat: activeChat, video: true })}
              >
                <Video size={18} />
                <span>Video</span>
              </button>
              <button onClick={() => toggleMuteChat(activeChat.id)}>
                {activeChat.muted ? <Bell size={18} /> : <BellOff size={18} />}
                <span>{activeChat.muted ? 'Unmute' : 'Mute'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="tg-info-section">
          {activeChat.username && (
            <div className="tg-info-row">
              <AtSign size={18} className="tg-info-row-icon" />
              <div>
                <div className="tg-info-row-val">@{activeChat.username}</div>
                <div className="tg-info-row-lbl">Username</div>
              </div>
            </div>
          )}
          {activeChat.phone && (
            <div className="tg-info-row">
              <Phone size={18} className="tg-info-row-icon" />
              <div>
                <div className="tg-info-row-val">{activeChat.phone}</div>
                <div className="tg-info-row-lbl">Mobile</div>
              </div>
            </div>
          )}
          {activeChat.bio && (
            <div className="tg-info-row">
              <Info size={18} className="tg-info-row-icon" />
              <div>
                <div className="tg-info-row-val">{activeChat.bio}</div>
                <div className="tg-info-row-lbl">Bio</div>
              </div>
            </div>
          )}
        </div>

        {/* Group Members */}
        {activeChat.type === 'group' && activeChat.members && (
          <div className="tg-info-section">
            <div className="tg-info-sec-title">
              <Users size={15} /> Members ({activeChat.members.length})
            </div>
            {activeChat.members.map((m) => (
              <div key={m.id} className="tg-member-row">
                <Avatar name={m.name} color={m.avatarColor} size={36} online={m.online} />
                <div className="tg-member-meta">
                  <div className="tg-member-name">{m.name}</div>
                  <div className="tg-member-role">{m.online ? 'online' : 'offline'}</div>
                </div>
                {m.role && m.role !== 'Member' && (
                  <span className="tg-member-badge">{m.role}</span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Shared Media Tabs */}
        <div className="tg-shared-section">
          <div className="tg-shared-tabs">
            <button
              className={tab === 'media' ? 'active' : ''}
              onClick={() => setTab('media')}
            >
              Media ({shared.media.length})
            </button>
            <button
              className={tab === 'files' ? 'active' : ''}
              onClick={() => setTab('files')}
            >
              Files ({shared.files.length})
            </button>
            <button
              className={tab === 'links' ? 'active' : ''}
              onClick={() => setTab('links')}
            >
              Links ({shared.links.length})
            </button>
            <button
              className={tab === 'voice' ? 'active' : ''}
              onClick={() => setTab('voice')}
            >
              Voice ({shared.voice.length})
            </button>
          </div>

          <div className="tg-shared-content">
            {tab === 'media' &&
              (shared.media.length === 0 ? (
                <div className="tg-shared-empty">
                  <ImageIcon size={28} />
                  <span>No shared photos yet</span>
                </div>
              ) : (
                <div className="tg-shared-grid">
                  {shared.media.map((m) => (
                    <img
                      key={m.id}
                      src={m.imageUrl}
                      alt=""
                      onClick={() =>
                        openModal('lightbox', {
                          imageUrl: m.imageUrl,
                          caption: m.text,
                          senderName: m.senderName,
                        })
                      }
                    />
                  ))}
                </div>
              ))}

            {tab === 'files' &&
              (shared.files.length === 0 ? (
                <div className="tg-shared-empty">
                  <FileText size={28} />
                  <span>No shared files yet</span>
                </div>
              ) : (
                shared.files.map((f) => (
                  <div key={f.id} className="tg-shared-item">
                    <FileText size={18} />
                    <div>
                      <div className="tg-shared-item-title">{f.fileName}</div>
                      <div className="tg-shared-item-sub">{formatBytes(f.fileSize)}</div>
                    </div>
                  </div>
                ))
              ))}

            {tab === 'links' &&
              (shared.links.length === 0 ? (
                <div className="tg-shared-empty">
                  <Link2 size={28} />
                  <span>No shared links yet</span>
                </div>
              ) : (
                shared.links.map((l) => (
                  <a
                    key={l.id}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tg-shared-item link"
                  >
                    <Link2 size={18} />
                    <div>
                      <div className="tg-shared-item-title">{l.url}</div>
                      <div className="tg-shared-item-sub">Shared by {l.sender}</div>
                    </div>
                  </a>
                ))
              ))}

            {tab === 'voice' &&
              (shared.voice.length === 0 ? (
                <div className="tg-shared-empty">
                  <Mic size={28} />
                  <span>No voice messages yet</span>
                </div>
              ) : (
                shared.voice.map((v) => (
                  <div key={v.id} className="tg-shared-item">
                    <Mic size={18} />
                    <div>
                      <div className="tg-shared-item-title">Voice Message</div>
                      <div className="tg-shared-item-sub">
                        {v.senderName} · {formatDuration(v.duration || 8)}
                      </div>
                    </div>
                  </div>
                ))
              ))}
          </div>
        </div>

        {activeChat.id !== 'saved' && (
          <div className="tg-info-danger-zone">
            <button
              className="tg-danger-btn"
              onClick={() => {
                deleteChat(activeChat.id);
                setShowInfoPanel(false);
              }}
            >
              <Trash2 size={17} />
              <span>Delete Chat</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
