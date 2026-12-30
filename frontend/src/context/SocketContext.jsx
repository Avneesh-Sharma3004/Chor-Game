import { createContext, useContext, useEffect, useState } from 'react';
import { connectSocket, disconnectSocket } from '../socket/socketClient';
import { SOCKET_EVENTS } from '../socket/socketEvents';
import { useAuth } from './AuthContext';
import { notify } from '../components/common/Toast';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      setSocket(null);
      setConnected(false);
      return undefined;
    }

    const s = connectSocket(token);
    setSocket(s);
    setConnected(s.connected);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onConnectError = (err) => {
      setConnected(false);
      if (err?.message?.toLowerCase().includes('token')) {
        notify.error('Real-time connection auth failed. Please sign in again.');
      }
    };
    const onSocketError = (payload) => {
      if (payload?.message) notify.error(payload.message);
    };

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('connect_error', onConnectError);
    s.on(SOCKET_EVENTS.SOCKET_ERROR, onSocketError);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('connect_error', onConnectError);
      s.off(SOCKET_EVENTS.SOCKET_ERROR, onSocketError);
    };
  }, [isAuthenticated, token]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
