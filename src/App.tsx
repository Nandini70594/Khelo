import { AppShell } from './components/layout/AppShell';
import { LeagueProvider } from './lib/leagueStore';
import { LiveGameProvider } from './lib/liveGameProvider';
import { useHashRoute } from './lib/router';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Competitions from './pages/Competitions';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import Players from './pages/Players';
import PlayerDetail from './pages/PlayerDetail';
import Matches from './pages/Matches';
import MatchDetail from './pages/MatchDetail';
import MainMatch from './pages/MainMatch';
import History from './pages/History';
import Scoresheet from './pages/Scoresheet';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

const publicPages: Record<string, JSX.Element> = {
  home: <Home />,
  login: <Login />,
  register: <Register />,
};

function renderAppPage(page: string, param?: string): JSX.Element {
  switch (page) {
    case 'dashboard': return <Dashboard />;
    case 'competitions': return <Competitions />;
    case 'teams': return <Teams />;
    case 'team': return <TeamDetail teamId={param ?? ''} />;
    case 'players': return <Players />;
    case 'player': return <PlayerDetail playerId={param ?? ''} />;
    case 'matches': return <Matches />;
    case 'match': return <MatchDetail matchId={param ?? ''} />;
    case 'main-match': return <MainMatch />;
    case 'history': return <History />;
    case 'scoresheet': return <Scoresheet />;
    case 'analytics': return <Analytics />;
    case 'settings': return <Settings />;
    default: return <Dashboard />;
  }
}

function RoutedApp() {
  const { page, param } = useHashRoute();

  if (page in publicPages) return publicPages[page];
  return <AppShell active={page}>{renderAppPage(page, param)}</AppShell>;
}

function App() {
  return (
    <LeagueProvider>
      <LiveGameProvider>
        <RoutedApp />
      </LiveGameProvider>
    </LeagueProvider>
  );
}

export default App;
