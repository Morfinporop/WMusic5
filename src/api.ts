import { Sound } from './types';

export interface UploadSoundInput {
  title: string;
  tags: string[];
  genre: string;
  description?: string;
  duration?: number;
  file?: File | null;
  coverFile?: File | null;
  urlInput?: string;
}

const API_BASE = typeof window !== 'undefined' ? window.location.origin : '';

function normalizeSound(sound: Sound): Sound {
  return {
    ...sound,
    uploadedAt: new Date(sound.uploadedAt),
  };
}

export async function fetchSounds(): Promise<Sound[]> {
  const res = await fetch(`${API_BASE}/api/sounds`);
  if (!res.ok) throw new Error('Failed to load sounds');
  const data = (await res.json()) as Sound[];
  return data.map(normalizeSound);
}

export async function uploadSound(input: UploadSoundInput): Promise<Sound> {
  const form = new FormData();
  form.append('title', input.title);
  form.append('genre', input.genre);
  form.append('tags', JSON.stringify(input.tags));
  form.append('description', input.description || '');
  form.append('duration', String(input.duration || 0));
  if (input.urlInput) form.append('urlInput', input.urlInput);
  if (input.file) form.append('audio', input.file);
  if (input.coverFile) form.append('cover', input.coverFile);

  const res = await fetch(`${API_BASE}/api/sounds`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw new Error('Failed to upload sound');
  const data = (await res.json()) as Sound;
  return normalizeSound(data);
}

export async function removeSound(soundId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/sounds/${soundId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete sound');
}