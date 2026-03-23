import { Page, Playlist, Sound } from '../types';
import { localizeTitle } from '../utils/text';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  recentSounds: Sound[];
  recentPlaylists: Playlist[];
  onPlayRecent: (sound: Sound) => void;
  onOpenPlaylist: (playlist: Playlist) => void;
  lang?: 'ru' | 'en';
}

interface NavItem { id: Page; label: string; icon: React.ReactNode; badge?: string; }
const navItems: NavItem[] = [
  {
    id: 'home',
    label: 'Главная',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    id: 'music',
    label: 'Музыка',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
      </svg>
    ),
    badge: 'BETA',
  },
  {
    id: 'favorites',
    label: 'Избранные',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
    ),
  },
  {
    id: 'my_songs',
    label: 'Мои песни',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="M10 16V8l7-1v8" />
        <circle cx="8.5" cy="16.5" r="1.5" />
        <circle cx="17" cy="15" r="1.5" />
      </svg>
    ),
  },
];

const bottomItems = [
  {
    id: 'rights' as Page,
    label: 'Защита прав',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    id: 'telegram' as Page,
    label: 'Telegram',
    icon: <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQCodCp-cYwcl3YZM49XsRf7VAmUnvJ_y21NQ&s" alt="telegram" style={{ width: 17, height: 17, borderRadius: '50%' }} />,
  },
];

export default function Sidebar({
  currentPage,
  onNavigate,
  recentSounds,
  recentPlaylists,
  onPlayRecent,
  onOpenPlaylist,
  lang = 'ru',
}: SidebarProps) {
  return (
    <aside style={{
      width: '220px',
      flexShrink: 0,
      background: 'rgba(0,0,0,0.8)',
      backdropFilter: 'blur(20px)',
      borderRight: '1px solid rgba(255,255,255,0.06)',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
      padding: '8px 8px 16px',
    }}>
      <div style={{ fontSize: '11px', fontWeight: '700', color: '#555', letterSpacing: '0.8px', padding: '12px 14px 6px', textTransform: 'uppercase' }}>
        {lang === 'ru' ? 'Главная' : 'Main'}
      </div>

      {navItems.map(item => (
        <div
          key={item.id}
          className={`nav-item${currentPage === item.id ? ' active' : ''}`}
          onClick={() => onNavigate(item.id)}
        >
          <span style={{ opacity: currentPage === item.id ? 1 : 0.6, flexShrink: 0 }}>{item.icon}</span>
          <span>{item.label}</span>
          {item.badge && (
            <span style={{
              fontSize: '9px', fontWeight: '700', background: '#2a5a2a',
              color: '#4caf50', padding: '2px 5px', borderRadius: '4px', marginLeft: '2px',
            }}>
              {item.badge}
            </span>
          )}
        </div>
      ))}

      {(recentSounds.length > 0 || recentPlaylists.length > 0) && (
        <>
          <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '10px 0' }} />
          {recentSounds.length > 0 && (
            <div style={{ padding: '0 10px 8px' }}>
              <div style={{ fontSize: '10px', color: '#666', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.7px' }}>Недавно слушали</div>
              {recentSounds.slice(0, 3).map(sound => (
                <button
                  key={sound.id}
                  onClick={() => onPlayRecent(sound)}
                  style={{ width: '100%', textAlign: 'left', marginBottom: '6px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '8px', color: '#cfcfcf', padding: '7px 8px', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '12px' }}
                >
                  {localizeTitle(sound.title, lang)}
                </button>
              ))}
            </div>
          )}
          {recentPlaylists.length > 0 && (
            <div style={{ padding: '0 10px 4px' }}>
              <div style={{ fontSize: '10px', color: '#666', textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.7px' }}>Топ плейлисты</div>
              {recentPlaylists.slice(0, 3).map(playlist => (
                <button
                  key={playlist.id}
                  onClick={() => onOpenPlaylist(playlist)}
                  style={{ width: '100%', textAlign: 'left', marginBottom: '6px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '8px', color: '#cfcfcf', padding: '7px 8px', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '12px' }}
                >
                  {playlist.name}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <div style={{ flex: 1 }} />
      <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '8px 0' }} />

      {bottomItems.map(item => (
        <div
          key={item.id}
          className={`nav-item${currentPage === item.id ? ' active' : ''}`}
          onClick={() => {
            if (item.id === 'telegram') {
              window.open('https://t.me/WMusic67', '_blank');
              return;
            }
            onNavigate(item.id);
          }}
          style={{ position: 'relative' }}
        >
          <span style={{ opacity: 0.75, flexShrink: 0 }}>{item.icon}</span>
          <span>{item.label}</span>
        </div>
      ))}
    </aside>
  );
}
