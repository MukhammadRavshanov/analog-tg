import React from 'react';
import {
  Users,
  Megaphone,
  UserPlus,
  Phone,
  Bookmark,
  Settings,
  Moon,
  Sun,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { useTelegram } from '../context/TelegramContext';
import Avatar from './Avatar';

export default function DrawerMenu() {
  const {
    user,
    settings,
    updateSettings,
    showDrawer,
    setShowDrawer,
    selectChat,
    openModal,
    setIsLocked,
  } = useTelegram();

  if (!showDrawer) return null;

  const isDark = settings.theme !== 'day';

  const toggleThemeQuick = () => {
    updateSettings({ theme: isDark ? 'day' : 'night' });
  };

  const handleAction = (fn) => {
    setShowDrawer(false);
    fn();
  };

  return (
    <div className="tg-drawer-backdrop" onClick={() => setShowDrawer(false)}>
      <aside className="tg-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="tg-drawer-header">
          <div className="tg-drawer-top-row">
            <Avatar
              name={user.name}
              color={user.avatarColor}
              imageUrl={user.avatarUrl}
              size={58}
            />
            <div className="tg-drawer-top-actions">
              <button
                className="tg-icon-btn"
                onClick={toggleThemeQuick}
                title={isDark ? 'Switch to Day theme' : 'Switch to Night theme'}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <button
                className="tg-icon-btn"
                onClick={() => setShowDrawer(false)}
                title="Close menu"
              >
                <X size={20} />
              </button>
            </div>
          </div>
          <div className="tg-drawer-user">
            <div className="tg-drawer-name">
              {user.name}
              {user.premium && (
                <Sparkles size={15} className="tg-premium-star" title="Telegram Premium" />
              )}
            </div>
            <div className="tg-drawer-phone">{user.phone}</div>
          </div>
        </div>

        <nav className="tg-drawer-nav">
          <button
            className="tg-drawer-item"
            onClick={() => handleAction(() => openModal('new-group'))}
          >
            <Users size={20} />
            <span>New Group</span>
          </button>
          <button
            className="tg-drawer-item"
            onClick={() => handleAction(() => openModal('new-channel'))}
          >
            <Megaphone size={20} />
            <span>New Channel</span>
          </button>
          <button
            className="tg-drawer-item"
            onClick={() => handleAction(() => openModal('new-chat'))}
          >
            <UserPlus size={20} />
            <span>New Contact / Chat</span>
          </button>
          <button
            className="tg-drawer-item"
            onClick={() => handleAction(() => openModal('calls'))}
          >
            <Phone size={20} />
            <span>Calls</span>
          </button>
          <button
            className="tg-drawer-item"
            onClick={() => handleAction(() => selectChat('saved'))}
          >
            <Bookmark size={20} />
            <span>Saved Messages</span>
          </button>
          <div className="tg-drawer-divider" />
          <button
            className="tg-drawer-item"
            onClick={() => handleAction(() => openModal('settings'))}
          >
            <Settings size={20} />
            <span>Settings</span>
          </button>
          {settings.passcodeEnabled && (
            <button
              className="tg-drawer-item"
              onClick={() => handleAction(() => setIsLocked(true))}
            >
              <Lock size={20} />
              <span>Lock App</span>
            </button>
          )}
        </nav>

        <div className="tg-drawer-footer">
          <span>Telegram Web Clone · React + Vite</span>
        </div>
      </aside>
    </div>
  );
}
