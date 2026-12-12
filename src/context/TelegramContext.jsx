import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { INITIAL_USER, INITIAL_SETTINGS, INITIAL_CHATS, INITIAL_STORIES } from '../data/initialData';
import { THEMES, AVATAR_COLORS } from '../types';
import { playSendSound, playReceiveSound } from '../utils/sound';

const TelegramContext = createContext(null);

const STORAGE_KEY = 'telegram_web_clone_v1';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const JOKES = [
  'Why do programmers prefer dark mode? Because light attracts bugs! 🐛',
  'A SQL query walks into a bar, walks up to two tables and asks: "Can I join you?"',
  'How many programmers does it take to change a light bulb? None, that’s a hardware problem.',
  'React developer’s favorite song: "UseEffect of You" 🎵',
];

const SMART_REPLIES = [
  'Ajoyib fikr! 👍',
  'Tushunarli, hozir ko‘rib chiqaman 👀',
  'Zo‘r! Keyinroq batafsil gaplashamiz 🚀',
  'Ha, albatta! Juda yaxshi chiqibdi 🔥',
  'Rahmat, qabul qildim! ✅',
];

export function TelegramProvider({ children }) {
  const saved = useMemo(() => loadSavedState(), []);

  const [user, setUser] = useState(saved?.user || INITIAL_USER);
  const [settings, setSettings] = useState(saved?.settings || INITIAL_SETTINGS);
  const [chats, setChats] = useState(saved?.chats || INITIAL_CHATS);
  const [stories, setStories] = useState(saved?.stories || INITIAL_STORIES);
  const [activeChatId, setActiveChatId] = useState(saved?.activeChatId || 'aziz');
  const [isLocked, setIsLocked] = useState(Boolean(saved?.settings?.passcodeEnabled));

  const [folder, setFolder] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);

  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [selectedMsgs, setSelectedMsgs] = useState([]);
  const [typingChats, setTypingChats] = useState({});
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);

  const [activeStoryId, setActiveStoryId] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [modalData, setModalData] = useState(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ user, settings, chats, stories, activeChatId })
      );
    } catch {
      // ignore quota errors for large base64 files
    }
  }, [user, settings, chats, stories, activeChatId]);

  // Apply theme CSS variables
  useEffect(() => {
    const theme = THEMES[settings.theme] || THEMES.night;
    const root = document.documentElement;
    Object.entries(theme.vars).forEach(([k, v]) => {
      root.style.setProperty(k, v);
    });
    root.style.setProperty('--msg-font-size', `${settings.fontSize}px`);
    root.style.setProperty('--msg-radius', `${settings.bubbleRadius}px`);
    root.setAttribute('data-theme', theme.id);
  }, [settings.theme, settings.fontSize, settings.bubbleRadius]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || null,
    [chats, activeChatId]
  );

  const openModal = useCallback((name, data = null) => {
    setActiveModal(name);
    setModalData(data);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
    setModalData(null);
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(INITIAL_USER);
    setSettings(INITIAL_SETTINGS);
    setChats(INITIAL_CHATS);
    setStories(INITIAL_STORIES);
    setActiveChatId('aziz');
    setIsLocked(false);
    closeModal();
  }, [closeModal]);

  const selectChat = useCallback((chatId) => {
    setActiveChatId(chatId);
    setReplyTo(null);
    setEditingMsg(null);
    setSelectedMsgs([]);
    if (chatId) {
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c))
      );
    }
  }, []);

  const jumpToMessage = useCallback((msgId) => {
    setHighlightedMsgId(msgId);
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => setHighlightedMsgId(null), 1800);
  }, []);

  const triggerSimulatedReply = useCallback(
    (chatId, userText) => {
      const target = chats.find((c) => c.id === chatId);
      if (!target || target.type === 'saved' || target.type === 'channel') return;

      // Mark sent message as read after 700ms
      setTimeout(() => {
        setChats((prev) =>
          prev.map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.senderId === 'me' && m.status === 'sent' ? { ...m, status: 'read' } : m
                  ),
                }
              : c
          )
        );
      }, 700);

      // Bot or contact typing + reply
      const shouldReply = target.type === 'bot' || target.type === 'private' || target.type === 'group';
      if (!shouldReply) return;

      const delayTyping = target.type === 'bot' ? 400 : 1000;
      const delayReply = target.type === 'bot' ? 1200 : 2400;

      setTimeout(() => {
        setTypingChats((prev) => ({
          ...prev,
          [chatId]: target.type === 'group' ? 'Azizbek is typing...' : 'typing...',
        }));
      }, delayTyping);

      setTimeout(() => {
        setTypingChats((prev) => {
          const copy = { ...prev };
          delete copy[chatId];
          return copy;
        });

        let replyText = '';
        let senderId = target.id;
        let senderName = target.name;
        let senderColor = undefined;

        if (target.type === 'bot') {
          const lower = (userText || '').trim().toLowerCase();
          if (lower === '/start' || lower === '/help') {
            replyText =
              '🤖 **HelperBot Commands:**\n• `/joke` — Random tech joke\n• `/time` — Current local time\n• `/roll` — Roll a 1–100 dice\n• Or just type any message!';
          } else if (lower === '/joke') {
            replyText = JOKES[Math.floor(Math.random() * JOKES.length)];
          } else if (lower === '/time') {
            replyText = `🕒 Current time: **${new Date().toLocaleTimeString()}**`;
          } else if (lower === '/roll') {
            replyText = `🎲 You rolled **${Math.floor(Math.random() * 100) + 1}**!`;
          } else {
            replyText = `Got it! You said: "${userText || 'media'}" ✨\nTry \`/help\` to see my commands.`;
          }
        } else if (target.type === 'group') {
          const responders = target.members?.filter((m) => m.id !== 'me') || [];
          const pick = responders[Math.floor(Math.random() * responders.length)] || {
            id: 'aziz',
            name: 'Azizbek Karimov',
          };
          senderId = pick.id;
          senderName = pick.name;
          senderColor = '#ff885e';
          replyText = SMART_REPLIES[Math.floor(Math.random() * SMART_REPLIES.length)];
        } else {
          replyText = SMART_REPLIES[Math.floor(Math.random() * SMART_REPLIES.length)];
        }

        const newReply = {
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderId,
          senderName,
          senderColor,
          type: 'text',
          text: replyText,
          timestamp: Date.now(),
          status: 'read',
          reactions: {},
        };

        setChats((prev) =>
          prev.map((c) => {
            if (c.id !== chatId) return c;
            const isActive = activeChatId === chatId;
            return {
              ...c,
              unreadCount: isActive ? 0 : (c.unreadCount || 0) + 1,
              messages: [...c.messages, newReply],
            };
          })
        );
        playReceiveSound(settings.soundEnabled);
      }, delayReply);
    },
    [chats, activeChatId, settings.soundEnabled]
  );

  const sendMessage = useCallback(
    (chatId, payload) => {
      const targetChat = chats.find((c) => c.id === chatId);
      if (!targetChat) return;

      const msg = {
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderId: targetChat.type === 'channel' ? targetChat.id : 'me',
        senderName: targetChat.type === 'channel' ? targetChat.name : user.name,
        timestamp: Date.now(),
        status: targetChat.type === 'saved' || targetChat.type === 'channel' ? 'read' : 'sent',
        views: targetChat.type === 'channel' ? 1 : undefined,
        reactions: {},
        replyToId: replyTo?.id || payload.replyToId || null,
        ...payload,
      };

      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, draft: '', messages: [...c.messages, msg] }
            : c
        )
      );
      setReplyTo(null);
      playSendSound(settings.soundEnabled);

      if (payload.type === 'text' || payload.type === 'voice' || payload.type === 'sticker') {
        triggerSimulatedReply(chatId, payload.text || payload.label || '');
      }
    },
    [chats, user.name, replyTo, settings.soundEnabled, triggerSimulatedReply]
  );

  const editMessage = useCallback((chatId, msgId, newText) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, text: newText, edited: true } : m
              ),
            }
          : c
      )
    );
    setEditingMsg(null);
  }, []);

  const deleteMessages = useCallback((chatId, msgIds) => {
    const idSet = new Set(msgIds);
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              pinnedMessageId: idSet.has(c.pinnedMessageId) ? null : c.pinnedMessageId,
              messages: c.messages.filter((m) => !idSet.has(m.id)),
            }
          : c
      )
    );
    setSelectedMsgs([]);
  }, []);

  const toggleReaction = useCallback((chatId, msgId, emoji) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== msgId) return m;
            const reactions = { ...(m.reactions || {}) };
            const users = reactions[emoji] || [];
            if (users.includes('me')) {
              const next = users.filter((u) => u !== 'me');
              if (next.length === 0) delete reactions[emoji];
              else reactions[emoji] = next;
            } else {
              reactions[emoji] = [...users, 'me'];
            }
            return { ...m, reactions };
          }),
        };
      })
    );
  }, []);

  const votePoll = useCallback((chatId, msgId, optionId) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          messages: c.messages.map((m) => {
            if (m.id !== msgId || !m.poll) return m;
            const options = m.poll.options.map((opt) => {
              const hasVoted = opt.votes.includes('me');
              if (opt.id === optionId) {
                return {
                  ...opt,
                  votes: hasVoted ? opt.votes.filter((v) => v !== 'me') : [...opt.votes, 'me'],
                };
              }
              return m.poll.multiple
                ? opt
                : { ...opt, votes: opt.votes.filter((v) => v !== 'me') };
            });
            return { ...m, poll: { ...m.poll, options } };
          }),
        };
      })
    );
  }, []);

  const togglePinMessage = useCallback((chatId, msgId) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? { ...c, pinnedMessageId: c.pinnedMessageId === msgId ? null : msgId }
          : c
      )
    );
  }, []);

  const forwardMessages = useCallback(
    (targetChatId, msgs) => {
      const copies = msgs.map((m, idx) => ({
        ...m,
        id: `m-fwd-${Date.now()}-${idx}`,
        senderId: 'me',
        senderName: user.name,
        forwardedFrom: m.senderName || 'Unknown',
        timestamp: Date.now() + idx,
        status: 'sent',
        reactions: {},
        replyToId: null,
      }));
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId ? { ...c, messages: [...c.messages, ...copies] } : c
        )
      );
      setSelectedMsgs([]);
      selectChat(targetChatId);
      playSendSound(settings.soundEnabled);
    },
    [user.name, selectChat, settings.soundEnabled]
  );

  const togglePinChat = useCallback((chatId) => {
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, pinned: !c.pinned } : c))
    );
  }, []);

  const toggleMuteChat = useCallback((chatId) => {
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, muted: !c.muted } : c))
    );
  }, []);

  const toggleArchiveChat = useCallback((chatId) => {
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, archived: !c.archived } : c))
    );
  }, []);

  const markChatUnread = useCallback((chatId) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId ? { ...c, unreadCount: c.unreadCount > 0 ? 0 : 1 } : c
      )
    );
  }, []);

  const deleteChat = useCallback(
    (chatId) => {
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      if (activeChatId === chatId) setActiveChatId(null);
    },
    [activeChatId]
  );

  const updateDraft = useCallback((chatId, draft) => {
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, draft } : c))
    );
  }, []);

  const createChat = useCallback(
    ({ type, name, username, bio, members = [] }) => {
      const id = `chat-${Date.now()}`;
      const newChat = {
        id,
        type,
        name: name.trim(),
        username: username?.trim() || name.toLowerCase().replace(/\s+/g, '_'),
        avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        online: type === 'private',
        lastSeen: type === 'private' ? 'online' : undefined,
        verified: false,
        pinned: false,
        muted: false,
        archived: false,
        unreadCount: 0,
        draft: '',
        bio: bio || '',
        subscribers: type === 'channel' ? 1 : undefined,
        members:
          type === 'group'
            ? [{ id: 'me', name: user.name, role: 'Owner', online: true, avatarColor: user.avatarColor }, ...members]
            : undefined,
        messages: [
          {
            id: `m-init-${Date.now()}`,
            senderId: type === 'channel' ? id : 'me',
            senderName: type === 'channel' ? name.trim() : user.name,
            type: 'text',
            text:
              type === 'group'
                ? `🎉 Group "${name.trim()}" created!`
                : type === 'channel'
                ? `📢 Channel "${name.trim()}" created!`
                : `👋 Started a new chat with ${name.trim()}`,
            timestamp: Date.now(),
            status: 'read',
            reactions: {},
          },
        ],
      };
      setChats((prev) => [newChat, ...prev]);
      selectChat(id);
      closeModal();
    },
    [user.name, user.avatarColor, selectChat, closeModal]
  );

  const toggleSelectMsg = useCallback((msgId) => {
    setSelectedMsgs((prev) =>
      prev.includes(msgId) ? prev.filter((id) => id !== msgId) : [...prev, msgId]
    );
  }, []);

  const clearSelectedMsgs = useCallback(() => setSelectedMsgs([]), []);

  const addStory = useCallback(
    ({ text, bg, imageUrl }) => {
      const newItem = {
        id: `si-${Date.now()}`,
        bg,
        text,
        imageUrl,
        createdAt: Date.now(),
      };
      setStories((prev) => {
        const existing = prev.find((s) => s.userId === 'me');
        if (existing) {
          return prev.map((s) =>
            s.userId === 'me'
              ? { ...s, viewed: false, items: [...s.items, newItem] }
              : s
          );
        }
        return [
          {
            id: 'story-me',
            userId: 'me',
            userName: 'My Story',
            avatarColor: user.avatarColor,
            viewed: false,
            items: [newItem],
          },
          ...prev,
        ];
      });
      closeModal();
    },
    [user.avatarColor, closeModal]
  );

  const markStoryViewed = useCallback((storyId) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s))
    );
  }, []);

  const value = {
    user,
    updateUser,
    settings,
    updateSettings,
    resetAllData,
    isLocked,
    setIsLocked,
    chats,
    activeChatId,
    activeChat,
    selectChat,
    typingChats,
    highlightedMsgId,
    jumpToMessage,
    stories,
    addStory,
    markStoryViewed,
    activeStoryId,
    setActiveStoryId,
    folder,
    setFolder,
    searchQuery,
    setSearchQuery,
    showInfoPanel,
    setShowInfoPanel,
    showDrawer,
    setShowDrawer,
    replyTo,
    setReplyTo,
    editingMsg,
    setEditingMsg,
    selectedMsgs,
    toggleSelectMsg,
    clearSelectedMsgs,
    activeModal,
    modalData,
    openModal,
    closeModal,
    sendMessage,
    editMessage,
    deleteMessages,
    toggleReaction,
    votePoll,
    togglePinMessage,
    forwardMessages,
    togglePinChat,
    toggleMuteChat,
    toggleArchiveChat,
    markChatUnread,
    deleteChat,
    updateDraft,
    createChat,
  };

  return <TelegramContext.Provider value={value}>{children}</TelegramContext.Provider>;
}

export function useTelegram() {
  const ctx = useContext(TelegramContext);
  if (!ctx) throw new Error('useTelegram must be used inside TelegramProvider');
  return ctx;
}
