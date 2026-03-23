import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Page, PlayerState, Playlist, Sound } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import SoundGrid from './components/SoundGrid';
import UploadModal from './components/UploadModal';
import BottomPlayer from './components/BottomPlayer';
import NowPlayingPanel from './components/NowPlayingPanel';
import ChartsPage from './components/ChartsPage';
import SearchPage from './components/SearchPage';
import LibraryPage from './components/LibraryPage';
import SettingsModal from './components/SettingsModal';
import { localizeTitle } from './utils/text';
import { fetchSounds, removeSound, UploadSoundInput, uploadSound } from './api';

function similarity(a: string, b: string): number {
  const aa = a.toLowerCase();
  const bb = b.toLowerCase();
  if (!bb.trim()) return 0;
  if (aa.includes(bb) || bb.includes(aa)) return 1;
  const parts = bb.split(' ').filter(Boolean);
  return parts.reduce((acc, p) => acc + (aa.includes(p) ? 0.25 : 0), 0);
}

function loadSounds(): Sound[] {
  try {
    const raw = localStorage.getItem('wmusic_sounds');
    if (!raw) return [];
    return JSON.parse(raw).map((s: Sound) => ({ ...s, uploadedAt: new Date(s.uploadedAt) }));
  } catch {
    return [];
  }
}

function safeSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors to avoid white screen on production.
  }
}

function loadPlaylists(): Playlist[] {
  try {
    const raw = localStorage.getItem('wmusic_playlists');
    if (!raw) return [];
    return JSON.parse(raw).map((p: Playlist) => ({ ...p, createdAt: new Date(p.createdAt) }));
  } catch {
    return [];
  }
}

export default function App() {
  const [page, setPage] = useState<Page>('home');
  const [sounds, setSounds] = useState<Sound[]>(loadSounds);
  const [playlists, setPlaylists] = useState<Playlist[]>(loadPlaylists);
  const [showUpload, setShowUpload] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const lang: 'ru' | 'en' = 'ru';
  const [soundpadList, setSoundpadList] = useState<Sound[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('wmusic_liked') || '[]'));
    } catch {
      return new Set();
    }
  });
  const [recentSoundIds, setRecentSoundIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('wmusic_recent_sounds') || '[]');
    } catch {
      return [];
    }
  });
  const [playerState, setPlayerState] = useState<PlayerState>({
    currentSound: null,
    isPlaying: false,
    progress: 0,
    volume: 0.85,
    queue: [],
    shuffle: false,
    repeat: false,
    currentTime: 0,
    currentIndex: -1,
  });
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [completedOnceIds, setCompletedOnceIds] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('wmusic_completed_once') || '[]'));
    } catch {
      return new Set();
    }
  });
  const [downloadedOnceIds, setDownloadedOnceIds] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('wmusic_downloaded_once') || '[]'));
    } catch {
      return new Set();
    }
  });

  const audioRef = useRef<HTMLAudioElement>(null);
  const toastRef = useRef<number | null>(null);
  const [bannerIndex, setBannerIndex] = useState(0);

  useEffect(() => {
    let mounted = true;
    fetchSounds()
      .then((serverSounds) => {
        if (!mounted) return;
        if (serverSounds.length > 0) {
          setSounds(serverSounds);
        }
      })
      .catch(() => {
        // Keep local fallback if server is temporarily unavailable.
      });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (text: string) => {
    setToast(text);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    safeSet('wmusic_sounds', sounds);
  }, [sounds]);

  useEffect(() => {
    safeSet('wmusic_liked', [...likedIds]);
  }, [likedIds]);

  useEffect(() => {
    safeSet('wmusic_recent_sounds', recentSoundIds);
  }, [recentSoundIds]);

  useEffect(() => {
    safeSet('wmusic_completed_once', [...completedOnceIds]);
  }, [completedOnceIds]);

  useEffect(() => {
    safeSet('wmusic_downloaded_once', [...downloadedOnceIds]);
  }, [downloadedOnceIds]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setBannerIndex(prev => (prev + 1) % 2);
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const syncPlaylists = useCallback(() => {
    setPlaylists(loadPlaylists());
  }, []);

  useEffect(() => {
    const id = window.setInterval(syncPlaylists, 1500);
    return () => clearInterval(id);
  }, [syncPlaylists]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playerState.currentSound?.url) return;
    if (audio.src !== playerState.currentSound.url) {
      audio.src = playerState.currentSound.url;
    }
    audio.volume = playerState.volume;
    if (playerState.isPlaying) audio.play().catch(() => undefined);
  }, [playerState.currentSound?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playerState.isPlaying) audio.play().catch(() => undefined);
    else audio.pause();
  }, [playerState.isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = playerState.volume;
  }, [playerState.volume]);

  const rememberRecent = (soundId: string) => {
    setRecentSoundIds(prev => [soundId, ...prev.filter(x => x !== soundId)].slice(0, 3));
  };

  const playSound = useCallback((sound: Sound, all: Sound[] = sounds) => {
    setPlayerState(prev => {
      if (prev.currentSound?.id === sound.id) {
        return { ...prev, isPlaying: !prev.isPlaying };
      }
      const source = all.length ? all : sounds;
      const idx = Math.max(0, source.findIndex(s => s.id === sound.id));
      return {
        ...prev,
        currentSound: sound,
        isPlaying: true,
        queue: source,
        currentIndex: idx,
        progress: 0,
        currentTime: 0,
      };
    });
    rememberRecent(sound.id);
    setNowPlayingOpen(true);
  }, [sounds]);

  const playNext = useCallback(() => {
    setPlayerState(prev => {
      if (!prev.queue.length) return prev;
      const currentQueueIndex = prev.currentIndex >= 0
        ? prev.currentIndex
        : prev.queue.findIndex(s => s.id === prev.currentSound?.id);
      if (prev.shuffle) {
        const random = Math.floor(Math.random() * prev.queue.length);
        rememberRecent(prev.queue[random].id);
        return {
          ...prev,
          currentSound: prev.queue[random],
          currentIndex: random,
          isPlaying: true,
          progress: 0,
          currentTime: 0,
        };
      }
      const next = currentQueueIndex + 1;
      if (next >= prev.queue.length) {
        if (!prev.repeat) {
          rememberRecent(prev.queue[0].id);
          return {
            ...prev,
            currentSound: prev.queue[0],
            currentIndex: 0,
            isPlaying: true,
            progress: 0,
            currentTime: 0,
          };
        }
        return {
          ...prev,
          currentSound: prev.queue[0],
          currentIndex: 0,
          isPlaying: true,
          progress: 0,
          currentTime: 0,
        };
      }
      return {
        ...prev,
        currentSound: prev.queue[next],
        currentIndex: next,
        isPlaying: true,
        progress: 0,
        currentTime: 0,
      };
    });
    setNowPlayingOpen(true);
  }, []);

  const playPrev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setPlayerState(prev => ({ ...prev, currentTime: 0, progress: 0 }));
      return;
    }
    setPlayerState(prev => {
      if (!prev.queue.length) return prev;
      const currentQueueIndex = prev.currentIndex >= 0
        ? prev.currentIndex
        : Math.max(0, prev.queue.findIndex(s => s.id === prev.currentSound?.id));
      const prevIndex = currentQueueIndex - 1 < 0 ? prev.queue.length - 1 : currentQueueIndex - 1;
      rememberRecent(prev.queue[prevIndex].id);
      return {
        ...prev,
        currentSound: prev.queue[prevIndex],
        currentIndex: prevIndex,
        isPlaying: true,
        progress: 0,
        currentTime: 0,
      };
    });
    setNowPlayingOpen(true);
  }, []);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setPlayerState(prev => ({
      ...prev,
      progress: audio.currentTime / audio.duration,
      currentTime: audio.currentTime,
    }));
  };

  const handleEnded = () => {
    const endedId = playerState.currentSound?.id;
    if (endedId) {
      setCompletedOnceIds(prev => {
        if (prev.has(endedId)) return prev;
        setSounds(current => current.map(s => (s.id === endedId ? { ...s, plays: s.plays + 1 } : s)));
        const next = new Set(prev);
        next.add(endedId);
        return next;
      });
    }
    setPlayerState(prev => ({
      ...prev,
      isPlaying: false,
      progress: 1,
      currentTime: prev.currentSound?.duration || prev.currentTime,
    }));
  };

  const seek = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    audio.currentTime = clamped * audio.duration;
    setPlayerState(prev => ({ ...prev, progress: clamped, currentTime: audio.currentTime }));
  };

  const toggleLike = (id: string) => {
    const alreadyLiked = likedIds.has(id);
    setLikedIds(prev => {
      const next = new Set(prev);
      if (alreadyLiked) next.delete(id);
      else next.add(id);
      return next;
    });
    setSounds(prev => prev.map(s => {
      if (s.id !== id) return s;
      return {
        ...s,
        likes: Math.max(0, s.likes + (alreadyLiked ? -1 : 1)),
      };
    }));
    showToast(alreadyLiked ? 'Лайк убран -1' : 'Лайк +1');
  };

  const downloadSound = (sound: Sound) => {
    if (!sound.url) return;
    const a = document.createElement('a');
    a.href = sound.url;
    a.download = `${sound.title}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setDownloadedOnceIds(prev => {
      if (prev.has(sound.id)) return prev;
      setSounds(current => current.map(s => (s.id === sound.id ? { ...s, downloads: s.downloads + 1 } : s)));
      return new Set([...prev, sound.id]);
    });
    showToast('Файл скачивается');
  };

  const addSound = async (payload: UploadSoundInput) => {
    try {
      const created = await uploadSound(payload);
      setSounds(prev => [{ ...created, isMine: true }, ...prev]);
      setShowUpload(false);
      setPage('my_songs');
      showToast('Музыка загружена');
    } catch {
      showToast('Ошибка загрузки на сервер');
    }
  };

  const addToSoundpad = (sound: Sound) => {
    setSoundpadList(prev => {
      if (prev.find(x => x.id === sound.id)) return prev;
      return [...prev, sound];
    });
    showToast('Добавлено в SoundPad');
  };

  const recentSounds = useMemo(
    () => recentSoundIds.map(id => sounds.find(s => s.id === id)).filter(Boolean) as Sound[],
    [recentSoundIds, sounds],
  );

  const recentPlaylists = useMemo(() => playlists.slice(0, 3), [playlists]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    sounds.forEach(sound => {
      sound.tags.forEach(tag => {
        const normalized = tag.trim().toLowerCase();
        if (normalized) set.add(normalized);
      });
      if (sound.genre?.trim()) set.add(sound.genre.trim().toLowerCase());
    });
    return ['all', ...[...set].slice(0, 16)];
  }, [sounds]);

  const categorized = useMemo(() => {
    if (regionFilter === 'all') return sounds;
    return sounds.filter(s => s.tags.some(t => t.toLowerCase().includes(regionFilter)));
  }, [sounds, regionFilter]);

  const trendingSounds = useMemo(
    () => [...categorized].sort((a, b) => (b.plays * 2 + b.likes * 3) - (a.plays * 2 + a.likes * 3)),
    [categorized],
  );
  const likedSounds = useMemo(() => sounds.filter(s => likedIds.has(s.id)), [sounds, likedIds]);
  const mySounds = useMemo(() => sounds.filter(s => s.isMine), [sounds]);

  const searchResults = searchQuery.trim()
    ? [...sounds]
        .filter(s => similarity(`${s.title} ${s.tags.join(' ')}`, searchQuery) > 0)
        .sort((a, b) => similarity(`${b.title} ${b.tags.join(' ')}`, searchQuery) - similarity(`${a.title} ${a.tags.join(' ')}`, searchQuery))
    : [];

  const currentSoundTime = playerState.currentSound ? playerState.currentTime : 0;

  const commonProps = {
    currentSound: playerState.currentSound,
    isPlaying: playerState.isPlaying,
    currentTime: currentSoundTime,
    likedIds,
    onPlay: playSound,
    onLike: toggleLike,
    onDownload: downloadSound,
    onAddToSoundpad: addToSoundpad,
  };

  const handleDeleteMySound = async (soundId: string) => {
    try {
      await removeSound(soundId);
    } catch {
      showToast('Не удалось удалить на сервере');
      return;
    }
    setSounds(prev => prev.filter(s => s.id !== soundId));
    setPlaylists(prev => {
      const updated = prev.map(pl => ({ ...pl, soundIds: pl.soundIds.filter(id => id !== soundId) }));
      safeSet('wmusic_playlists', updated);
      return updated;
    });
    if (playerState.currentSound?.id === soundId) {
      setPlayerState(prev => ({ ...prev, currentSound: null, isPlaying: false, queue: [], currentIndex: -1, progress: 0, currentTime: 0 }));
    }
    showToast('Музыка удалена');
  };

  const renderPage = () => {
    if (searchQuery.trim()) {
      return <SearchPage query={searchQuery} results={searchResults} allSounds={sounds} {...commonProps} />;
    }

    if (page === 'home') {
      return (
        <SoundGrid
          title={lang === 'ru' ? 'Главная' : 'Home'}
          sounds={trendingSounds}
          allSounds={sounds}
          showRegionFilter
          regionFilter={regionFilter}
          setRegionFilter={setRegionFilter}
          categories={categories}
          lang={lang}
          topBanner={(
            <div style={{
              height: 170,
              borderRadius: 14,
              overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.12)',
              marginBottom: 16,
              position: 'relative',
              background: '#070707',
            }}>
              <a
                href={bannerIndex === 0 ? 'https://funpay.com' : 'https://t.me/WMusic67'}
                target="_blank"
                rel="noreferrer"
                style={{ display: 'block', width: '100%', height: '100%' }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: bannerIndex === 0 ? 1 : 0,
                    transition: 'opacity 0.8s ease',
                    backgroundImage: 'url(https://cs19.pikabu.ru/s/2026/01/13/22/rm7ewgfm.jpg)',
                    backgroundPosition: 'center',
                    backgroundSize: 'cover',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: bannerIndex === 1 ? 1 : 0,
                    transition: 'opacity 0.8s ease',
                    background: 'linear-gradient(130deg, #0e0e0e 0%, #1f0c0c 40%, #120909 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 30,
                    fontWeight: 800,
                    textAlign: 'center',
                    padding: '0 28px',
                    lineHeight: 1.2,
                  }}
                >
                  Заказывайте у нас рекламу https://t.me/WMusic67 от поддержки WMusic
                </div>
              </a>
            </div>
          )}
          {...commonProps}
        />
      );
    }
    if (page === 'music') {
      return <ChartsPage sounds={sounds} title={lang === 'ru' ? 'Музыка' : 'Music'} layout="list" lang={lang} {...commonProps} />;
    }
    if (page === 'favorites') {
      return <LibraryPage likedSounds={likedSounds} allSounds={sounds} onPlaylistsChanged={syncPlaylists} lang={lang} {...commonProps} />;
    }
    if (page === 'my_songs') {
      return (
        <SoundGrid
          title={lang === 'ru' ? 'Мои песни' : 'My Songs'}
          sounds={mySounds}
          allSounds={mySounds}
          categories={categories}
          lang={lang}
          {...commonProps}
          onDelete={handleDeleteMySound}
          showDelete
        />
      );
    }
    if (page === 'rights') {
      return (
        <div style={{ padding: '24px 24px 100px', maxWidth: '900px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '12px' }}>Защита прав</h1>
          <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '20px', lineHeight: 1.7, color: '#cfcfcf' }}>
            <p>WMusic защищает каждого пользователя независимо от страны, пола, языка, происхождения и взглядов.</p>
            <p>Безопасность: мы не передаем персональные данные третьим лицам, кроме случаев, прямо предусмотренных законом.</p>
            <p>Авторство: любая добавленная музыка считается собственностью автора загрузки и платформы WMusic в части публикации и распространения внутри сервиса.</p>
            <p>Дизайн и интерфейс WMusic являются интеллектуальной собственностью платформы. Копирование визуала без согласования запрещено.</p>
            <p>Мы поддерживаем уважительное сообщество и прозрачные правила публикации для каждого автора.</p>
          </div>
        </div>
      );
    }

    return <SoundGrid title="Главная" sounds={trendingSounds} allSounds={sounds} showRegionFilter regionFilter={regionFilter} setRegionFilter={setRegionFilter} lang={lang} {...commonProps} />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#000', overflow: 'hidden' }}>
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onPause={() => setPlayerState(prev => (prev.isPlaying ? { ...prev, isPlaying: false } : prev))}
        onPlay={() => setPlayerState(prev => (!prev.isPlaying ? { ...prev, isPlaying: true } : prev))}
      />

        <Header
        searchQuery={searchQuery}
        onSearchChange={(q: string) => {
          setSearchQuery(q);
          if (q.trim()) setPage('search');
        }}
        onUploadClick={() => setShowUpload(true)}
        onLogoClick={() => {
          setPage('home');
          setSearchQuery('');
        }}
        onSettingsClick={() => setShowSettings(true)}
          lang={lang}
      />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar
          currentPage={page}
          onNavigate={(p: Page) => {
            setPage(p);
            setSearchQuery('');
          }}
          recentSounds={recentSounds}
          recentPlaylists={recentPlaylists}
          onPlayRecent={playSound}
          onOpenPlaylist={(playlist) => {
            const list = sounds.filter(s => playlist.soundIds.includes(s.id));
            if (list.length) playSound(list[0], list);
            setPage('favorites');
          }}
          lang={lang}
        />

        <main style={{ flex: 1, overflowY: 'auto', background: '#000' }}>{renderPage()}</main>

        {nowPlayingOpen && playerState.currentSound && (
          <NowPlayingPanel
            sound={playerState.currentSound}
            queue={playerState.queue.filter((_, i) => i > playerState.currentIndex)}
            likedIds={likedIds}
            onClose={() => setNowPlayingOpen(false)}
            onPlay={playSound}
            onLike={toggleLike}
            lang={lang}
          />
        )}
      </div>

      {playerState.currentSound && (
        <BottomPlayer
          state={playerState}
          likedIds={likedIds}
          onTogglePlay={() => setPlayerState(prev => ({ ...prev, isPlaying: !prev.isPlaying }))}
          onSeek={seek}
          onVolume={(v: number) => setPlayerState(prev => ({ ...prev, volume: v }))}
          onNext={playNext}
          onPrev={playPrev}
          onShuffle={() => setPlayerState(prev => ({ ...prev, shuffle: !prev.shuffle }))}
          onRepeat={() => setPlayerState(prev => ({ ...prev, repeat: !prev.repeat }))}
          onLike={toggleLike}
          onNowPlaying={() => setNowPlayingOpen(open => !open)}
          lang={lang}
        />
      )}

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} onUpload={addSound} availableGenres={categories.filter(c => c !== 'all')} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} lang={lang} />}

      {soundpadList.length > 0 && (
        <div style={{ position: 'fixed', right: 16, bottom: playerState.currentSound ? 88 : 16, width: 260, background: 'rgba(0,0,0,0.92)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 12, zIndex: 80 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#aaa', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>SoundPad</span>
            <button
              onClick={() => setSoundpadList([])}
              style={{ border: 'none', background: 'none', color: '#888', cursor: 'pointer', padding: 0 }}
              title="Закрыть"
            >
              ×
            </button>
          </div>
          {soundpadList.map(s => (
            <button
              key={s.id}
              onClick={() => playSound(s, soundpadList)}
              style={{ width: '100%', textAlign: 'left', marginBottom: 6, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: '#ddd', padding: '7px 9px', cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {localizeTitle(s.title, lang)}
            </button>
          ))}
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: playerState.currentSound ? 90 : 16, background: 'rgba(30,30,30,0.95)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '10px 16px', fontSize: 13, zIndex: 999 }}>
          {toast}
        </div>
      )}
    </div>
  );
}