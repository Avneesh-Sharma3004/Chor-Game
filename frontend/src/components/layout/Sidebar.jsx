import { NavLink } from 'react-router-dom';
import {
  Crown,
  Home,
  Search,
  Trophy,
  History,
  User,
  PlusSquare,
  LogIn,
  X,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';

const NAV_ITEMS = [
  { to: ROUTES.HOME, label: 'Dashboard', icon: Home, end: true },
  { to: ROUTES.CREATE_ROOM, label: 'Create Room', icon: PlusSquare },
  { to: ROUTES.JOIN_ROOM, label: 'Join Room', icon: LogIn },
  { to: ROUTES.SEARCH, label: 'Find Players', icon: Search },
  { to: ROUTES.LEADERBOARD, label: 'Leaderboard', icon: Trophy },
  { to: ROUTES.HISTORY, label: 'Game History', icon: History },
  { to: ROUTES.PROFILE, label: 'Profile', icon: User },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen w-64 shrink-0 bg-surface/95 lg:bg-surface/65 backdrop-blur-xl border-r border-white/[0.07] flex flex-col transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.07]">
          <NavLink
            to={ROUTES.HOME}
            onClick={onClose}
            className="flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold to-amber-600 flex items-center justify-center shadow-gold">
              <Crown className="w-5 h-5 text-[#090B16]" />
            </div>
            <div>
              <p className="font-display font-bold text-sm tracking-wider text-text leading-none">
                CHOR-SIPAHI
              </p>
              <p className="text-[10px] text-gold/90 tracking-widest uppercase mt-0.5">
                Royal Arena
              </p>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-text lg:hidden"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-primary/25 to-primary/10 text-white border border-primary/35 shadow-sm'
                    : 'text-muted hover:text-text hover:bg-white/[0.05] border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/[0.07]">
          <div className="rounded-xl bg-gradient-to-br from-gold/10 to-primary/10 border border-gold/25 p-3.5">
            <p className="font-display text-xs font-bold text-gold">
              Scoring Rules
            </p>
            <div className="grid grid-cols-2 gap-1.5 mt-2 text-[11px] text-muted">
              <span>Raja: <strong className="text-text">100</strong></span>
              <span>Mantri: <strong className="text-text">80 / 0</strong></span>
              <span>Sipahi: <strong className="text-text">50</strong></span>
              <span>Chor: <strong className="text-text">0</strong></span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
