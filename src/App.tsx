import { AdminPage } from './components/AdminPage';

const LIVE_STORE_URL = 'https://shritsharma999-beep.github.io/';

export default function App() {
  return (
    <AdminPage
      onNavigate={() => {
        window.open(LIVE_STORE_URL, '_blank', 'noopener,noreferrer');
      }}
    />
  );
}
