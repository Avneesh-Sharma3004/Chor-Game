import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { GameProvider } from './context/GameContext';
import ToastContainer from './components/common/Toast';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <GameProvider>
            <ToastContainer />
            <AppRoutes />
          </GameProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
