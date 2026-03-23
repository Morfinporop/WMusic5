interface SettingsModalProps {
  onClose: () => void;
  lang: 'ru' | 'en';
}

export default function SettingsModal({ onClose, lang }: SettingsModalProps) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(16px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'fadeIn 0.2s ease',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: '#0d0d0d',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '14px',
        width: '100%', maxWidth: '520px',
        animation: 'fadeIn 0.25s ease',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{ padding: '22px 24px', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#fff' }}>{lang === 'ru' ? 'Настройки' : 'Settings'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666', display: 'flex', padding: '4px', transition: 'color 0.15s' }}
            onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = '#fff'}
            onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = '#666'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div style={{ padding: '20px 24px' }}>
          {/* About */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <img
                src="https://img.freepik.com/premium-vector/letter-w-icon-logo_38694-10.jpg"
                alt="WMusic"
                style={{ width: '48px', height: '48px', borderRadius: '10px', objectFit: 'cover' }}
              />
              <div>
                 <div style={{ fontSize: '18px', fontWeight: '700', color: '#fff' }}>WMusic</div>
                 <div style={{ fontSize: '12px', color: '#ff5252', fontWeight: 700 }}>{lang === 'ru' ? 'Платформа для свободной публикации музыки' : 'Platform for open music publishing'}</div>
              </div>
            </div>
            <p style={{ fontSize: '13px', color: '#c9c9c9', lineHeight: '1.6' }}>{lang === 'ru' ? 'Платформа для обмена музыкой. Загруженные треки не удаляются с платформы автоматически.' : 'Music sharing platform. Uploaded tracks are not automatically removed.'}</p>
          </div>

          <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', marginBottom: '20px' }} />

          {/* Settings items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{
              background: 'linear-gradient(180deg, rgba(255,0,0,0.14) 0%, rgba(255,255,255,0.04) 100%)',
              boxShadow: 'inset 0 0 0 1px rgba(255,80,80,0.35), inset 0 -24px 40px rgba(0,0,0,0.35)',
              border: '1px solid rgba(255,60,60,0.42)',
              borderRadius: '10px',
              padding: '12px 14px',
              color: '#f3f3f3',
              fontSize: '13px',
              lineHeight: 1.6,
            }}>
              {lang === 'ru'
                ? 'Данные пользователей не передаются третьим лицам. Мы поддерживаем безопасную публикацию контента и защищаем авторство каждой загруженной композиции.'
                : 'User data is not shared with third parties. We support safe publishing and protect authorship for every uploaded track.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
