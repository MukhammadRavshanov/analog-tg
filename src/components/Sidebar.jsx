import React, { useState, useMemo } from 'react';
import {
  Menu,
  Search,
  X,
  Pin,
  VolumeX,
  Check,
  CheckCheck,
  Archive,
  Plus,
  Users,
  Megaphone,
  UserPlus,
  Trash2,
  MailOpen,
  Mail,
  Camera,
} from 'lucide-react';
import { useTelegram } from '../context/TelegramContext';
import Avatar from './Avatar';
import { formatChatListTime, getMessagePreview } from '../utils/format';

const FOLDERS = [
  { id: 'all', label: 'All' },
  { id: 'private', label: 'Personal' },
  { id: 'group', label: 'Groups' },
  { id: 'channel', label: 'Channels' },
  { id: 'bot', label: 'Bots' },
  { id: 'unread', label: 'Unread' },
];

export default function Sidebar() {
  const {
    user,
    chats,
    activeChatId,
    selectChat,
    typingChats,
    stories,
    setActiveStoryId,
    folder,
    setFolder,
    searchQuery,
    setSearchQuery,
    setShowDrawer,
    openModal,
    togglePinChat,
    toggleMuteChat,
    toggleArchiveChat,
    markChatUnread,
    deleteChat,
  } = useTelegram();

  const [ctxMenu, setCtxMenu] = useState(null);
  const [fabOpen, setFabOpen] = useState(false);

  const archivedCount = useMemo(
    () => chats.filter((c) => c.archived).length,
    [chats]
  );

  const folderUnreadCounts = useMemo(() => {
    const counts = { all: 0, private: 0, group: 0, channel: 0, bot: 0, unread: 0 };
    chats.forEach((c) => {
      if (c.archived) return;
      if (c.unreadCount > 0) {
        counts.all += c.unreadCount;
        counts.unread += 1;
        if (counts[c.type] !== undefined) counts[c.type] += c.unreadCount;
      }
    });
    return counts;
  }, [chats]);

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chats
      .filter((c) => {
        if (folder === 'archived') return c.archived;
        if (c.archived && !q) return false;

        if (folder === 'unread' && c.unreadCount === 0) return false;
        if (
          folder !== 'all' &&
          folder !== 'unread' &&
          folder !== 'archived' &&
          c.type !== folder
        ) {
          return false;
        }

        if (!q) return true;
        const nameMatch = c.name.toLowerCase().includes(q);
        const userMatch = c.username?.toLowerCase().includes(q);
        const msgMatch = c.messages.some((m) =>
          (m.text || '').toLowerCase().includes(q)
        );
        return nameMatch || userMatch || msgMatch;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        const aTime = a.messages[a.messages.length - 1]?.timestamp || 0;
        const bTime = b.messages[b.messages.length - 1]?.timestamp || 0;
        return bTime - aTime;
      });
  }, [chats, folder, searchQuery]);

  const handleContextMenu = (e, chat) => {
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY, chat });
  };

  return (
    <aside
      className={`tg-sidebar ${activeChatId ? 'hide-on-mobile' : ''}`}
      onClick={() => {
        if (ctxMenu) setCtxMenu(null);
        if (fabOpen) setFabOpen(false);
      }}
    >
      {/* Top Search Header */}
      <div className="tg-sidebar-header">
        <button
          className="tg-icon-btn"
          onClick={() => setShowDrawer(true)}
          title="Menu"
        >
          <Menu size={22} />
        </button>

        <div className="tg-search-box">
          <Search size={17} className="tg-search-icon" />
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="tg-search-clear"
              onClick={() => setSearchQuery('')}
            >
              <X size={15} />
            </button>
          )}
        </div>

        <button
          className="tg-icon-btn"
          onClick={() => openModal('add-story')}
          title="Add Story"
        >
          <Camera size={20} />
        </button>
      </div>

      {/* Stories Strip */}
      <div className="tg-stories-bar">
        <button
          className="tg-story-pill"
          onClick={() => openModal('add-story')}
          title="Post a Story"
        >
          <div className="tg-story-add-ring">
            <Avatar
              name={user.name}
              color={user.avatarColor}
              imageUrl={user.avatarUrl}
              size={44}
            />
            <span className="tg-story-plus">
              <Plus size={12} strokeWidth={3} />
            </span>
          </div>
          <span className="tg-story-name">My Story</span>
        </button>

        {stories.map((story) => (
          <button
            key={story.id}
            className="tg-story-pill"
            onClick={() => setActiveStoryId(story.id)}
          >
            <Avatar
              name={story.userName}
              color={story.avatarColor}
              size={44}
              storyRing
              storyViewed={story.viewed}
            />
            <span className="tg-story-name">{story.userName}</span>
          </button>
        ))}
      </div>

      {/* Chat Folders */}
      <div className="tg-folders-bar">
        {FOLDERS.map((f) => (
          <button
            key={f.id}
            className={`tg-folder-tab ${folder === f.id ? 'active' : ''}`}
            onClick={() => setFolder(f.id)}
          >
            <span>{f.label}</span>
            {folderUnreadCounts[f.id] > 0 && (
              <span className="tg-folder-badge">{folderUnreadCounts[f.id]}</span>
            )}
          </button>
        ))}
      </div>

      {/* Archived Row */}
      {archivedCount > 0 && folder === 'all' && !searchQuery && (
        <button
          className="tg-archive-row"
          onClick={() => setFolder('archived')}
        >
          <div className="tg-archive-icon">
            <Archive size={20} />
          </div>
          <div className="tg-archive-info">
            <span className="tg-archive-title">Archived Chats</span>
            <span className="tg-archive-sub">{archivedCount} archived</span>
          </div>
        </button>
      )}

      {folder === 'archived' && (
        <div className="tg-archived-banner">
          <span>Archived Chats</span>
          <button onClick={() => setFolder('all')}>Back to All</button>
        </div>
      )}

      {/* Chat List */}
      <div className="tg-chat-list">
        {filteredChats.length === 0 ? (
          <div className="tg-empty-list">
            <p>No chats found</p>
            {searchQuery && (
              <button className="tg-btn-link" onClick={() => setSearchQuery('')}>
                Clear search
              </button>
            )}
          </div>
        ) : (
          filteredChats.map((chat) => {
            const lastMsg = chat.messages[chat.messages.length - 1];
            const isActive = chat.id === activeChatId;
            const isTyping = typingChats[chat.id];

            return (
              <div
                key={chat.id}
                className={`tg-chat-item ${isActive ? 'active' : ''}`}
                onClick={() => selectChat(chat.id)}
                onContextMenu={(e) => handleContextMenu(e, chat)}
              >
                <Avatar
                  name={chat.name}
                  type={chat.type}
                  color={chat.avatarColor}
                  imageUrl={chat.avatarUrl}
                  size={50}
                  online={chat.online}
                  verified={chat.verified}
                />

                <div className="tg-chat-meta">
                  <div className="tg-chat-row-top">
                    <div className="tg-chat-title">
                      <span>{chat.name}</span>
                      {chat.muted && (
                        <VolumeX size={14} className="tg-muted-icon" />
                      )}
                    </div>
                    <div className="tg-chat-time">
                      {lastMsg?.senderId === 'me' && (
                        <span className="tg-msg-check">
                          {lastMsg.status === 'read' ? (
                            <CheckCheck size={15} />
                          ) : (
                            <Check size={15} />
                          )}
                        </span>
                      )}
                      <span>
                        {lastMsg ? formatChatListTime(lastMsg.timestamp) : ''}
                      </span>
                    </div>
                  </div>

                  <div className="tg-chat-row-bottom">
                    <div className="tg-chat-preview">
                      {isTyping ? (
                        <span className="tg-typing-text">{isTyping}</span>
                      ) : chat.draft && !isActive ? (
                        <>
                          <span className="tg-draft-label">Draft: </span>
                          <span>{chat.draft}</span>
                        </>
                      ) : (
                        <>
                          {chat.type === 'group' && lastMsg && (
                            <span className="tg-preview-sender">
                              {lastMsg.senderId === 'me'
                                ? 'You'
                                : lastMsg.senderName?.split(' ')[0]}
                              :{' '}
                            </span>
                          )}
                          <span>{getMessagePreview(lastMsg)}</span>
                        </>
                      )}
                    </div>

                    <div className="tg-chat-badges">
                      {chat.pinned && (
                        <Pin size={14} className="tg-pin-icon" />
                      )}
                      {chat.unreadCount > 0 && (
                        <span
                          className={`tg-unread-badge ${
                            chat.muted ? 'muted' : ''
                          }`}
                        >
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Action Button */}
      <div className="tg-fab-container" onClick={(e) => e.stopPropagation()}>
        {fabOpen && (
          <div className="tg-fab-menu">
            <button
              onClick={() => {
                setFabOpen(false);
                openModal('new-channel');
              }}
            >
              <Megaphone size={17} />
              <span>New Channel</span>
            </button>
            <button
              onClick={() => {
                setFabOpen(false);
                openModal('new-group');
              }}
            >
              <Users size={17} />
              <span>New Group</span>
            </button>
            <button
              onClick={() => {
                setFabOpen(false);
                openModal('new-chat');
              }}
            >
              <UserPlus size={17} />
              <span>New Chat</span>
            </button>
          </div>
        )}
        <button
          className={`tg-fab ${fabOpen ? 'open' : ''}`}
          onClick={() => setFabOpen((v) => !v)}
          title="New Message"
        >
          {fabOpen ? <X size={22} /> : <Plus size={24} />}
        </button>
      </div>

      {/* Chat Context Menu */}
      {ctxMenu && (
        <div
          className="tg-context-menu"
          style={{
            top: Math.min(ctxMenu.y, window.innerHeight - 230),
            left: Math.min(ctxMenu.x, window.innerWidth - 200),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              togglePinChat(ctxMenu.chat.id);
              setCtxMenu(null);
            }}
          >
            <Pin size={16} />
            <span>{ctxMenu.chat.pinned ? 'Unpin' : 'Pin to top'}</span>
          </button>
          <button
            onClick={() => {
              toggleMuteChat(ctxMenu.chat.id);
              setCtxMenu(null);
            }}
          >
            <VolumeX size={16} />
            <span>{ctxMenu.chat.muted ? 'Unmute' : 'Mute notifications'}</span>
          </button>
          <button
            onClick={() => {
              markChatUnread(ctxMenu.chat.id);
              setCtxMenu(null);
            }}
          >
            {ctxMenu.chat.unreadCount > 0 ? (
              <MailOpen size={16} />
            ) : (
              <Mail size={16} />
            )}
            <span>
              {ctxMenu.chat.unreadCount > 0 ? 'Mark as read' : 'Mark as unread'}
            </span>
          </button>
          <button
            onClick={() => {
              toggleArchiveChat(ctxMenu.chat.id);
              setCtxMenu(null);
            }}
          >
            <Archive size={16} />
            <span>{ctxMenu.chat.archived ? 'Unarchive' : 'Archive'}</span>
          </button>
          {ctxMenu.chat.id !== 'saved' && (
            <button
              className="danger"
              onClick={() => {
                deleteChat(ctxMenu.chat.id);
                setCtxMenu(null);
              }}
            >
              <Trash2 size={16} />
              <span>Delete chat</span>
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
