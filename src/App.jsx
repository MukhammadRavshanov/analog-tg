import React from 'react';
import { TelegramProvider } from './context/TelegramContext';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import ChatInfoPanel from './components/ChatInfoPanel';
import DrawerMenu from './components/DrawerMenu';
import Modals, { PasscodeScreen, StoryViewerModal } from './components/Modals';

export default function App() {
  return (
    <TelegramProvider>
      <div className="tg-app-shell">
        <Sidebar />
        <ChatWindow />
        <ChatInfoPanel />
        <DrawerMenu />
        <Modals />
        <StoryViewerModal />
        <PasscodeScreen />
      </div>
    </TelegramProvider>
  );
}
