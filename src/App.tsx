import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./store/AuthStore";
import { AppProvider } from "./store/AppStore";
import { CloudSyncBridge } from "./components/CloudSyncBridge";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { ReservesPage } from "./pages/ReservesPage";
import { ReservePage } from "./pages/ReservePage";
import { AnimalsPage } from "./pages/AnimalsPage";
import { WeaponsPage } from "./pages/WeaponsPage";
import { AssistantPage } from "./pages/AssistantPage";
import { ChallengePage } from "./pages/ChallengePage";
import { OnlinePage } from "./pages/OnlinePage";
import { ControlsPage } from "./pages/ControlsPage";
import { TrackerPage } from "./pages/TrackerPage";
import { SettingsPage } from "./pages/SettingsPage";
import { LoginPage } from "./pages/LoginPage";
import { AccountPage } from "./pages/AccountPage";
import { AuthCallbackPage } from "./pages/AuthCallbackPage";
import { LobbyRoomPage } from "./pages/LobbyRoomPage";
import { DownloadPage } from "./pages/DownloadPage";
import { FriendsPage } from "./pages/FriendsPage";
import { ChatPage } from "./pages/ChatPage";
import { HomePage } from "./pages/HomePage";

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <CloudSyncBridge>
          <HashRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route element={<Layout />}>
                <Route path="/ueberblick" element={<Dashboard />} />
                <Route path="/reservate" element={<ReservesPage />} />
                <Route path="/reservate/:id" element={<ReservePage />} />
                <Route path="/tiere" element={<AnimalsPage />} />
                <Route path="/waffen" element={<WeaponsPage />} />
                <Route path="/assistent" element={<AssistantPage />} />
                <Route path="/challenge" element={<ChallengePage />} />
                <Route path="/online" element={<OnlinePage />} />
                <Route path="/online/:code" element={<LobbyRoomPage />} />
                <Route path="/download" element={<DownloadPage />} />
                <Route path="/tastenkuerzel" element={<ControlsPage />} />
                <Route path="/tracker" element={<TrackerPage />} />
                <Route path="/einstellungen" element={<SettingsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/konto" element={<AccountPage />} />
                <Route path="/freunde" element={<FriendsPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/chat/:id" element={<ChatPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
                <Route path="*" element={<Navigate to="/ueberblick" replace />} />
              </Route>
            </Routes>
          </HashRouter>
        </CloudSyncBridge>
      </AppProvider>
    </AuthProvider>
  );
}
