import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';
import { ROUTES } from '../constants/routes';

import Login from '../pages/Login';
import Register from '../pages/Register';
import Home from '../pages/Home';
import SearchPlayers from '../pages/SearchPlayers';
import CreateRoom from '../pages/CreateRoom';
import JoinRoom from '../pages/JoinRoom';
import Lobby from '../pages/Lobby';
import Game from '../pages/Game';
import Result from '../pages/Result';
import Profile from '../pages/Profile';
import Leaderboard from '../pages/Leaderboard';
import GameHistory from '../pages/GameHistory';
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<PublicRoute />}>
        <Route path={ROUTES.LOGIN} element={<Login />} />
        <Route path={ROUTES.REGISTER} element={<Register />} />
      </Route>

      {/* Protected App Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path={ROUTES.HOME} element={<Home />} />
        <Route path={ROUTES.SEARCH} element={<SearchPlayers />} />
        <Route path={ROUTES.CREATE_ROOM} element={<CreateRoom />} />
        <Route path={ROUTES.JOIN_ROOM} element={<JoinRoom />} />
        <Route path={ROUTES.LOBBY} element={<Lobby />} />
        <Route path={ROUTES.GAME} element={<Game />} />
        <Route path={ROUTES.RESULT} element={<Result />} />
        <Route path={ROUTES.PROFILE} element={<Profile />} />
        <Route path={ROUTES.PLAYER_PROFILE} element={<Profile />} />
        <Route path={ROUTES.LEADERBOARD} element={<Leaderboard />} />
        <Route path={ROUTES.HISTORY} element={<GameHistory />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
