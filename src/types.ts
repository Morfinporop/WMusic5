export interface Sound {
  id: string;
  title: string;
  duration: number;
  tags: string[];
  genre: string;
  uploadedAt: Date;
  plays: number;
  downloads: number;
  likes: number;
  url: string;
  coverUrl?: string;
  description?: string;
  isMine?: boolean;
}

export interface SoundRequest {
  id: string;
  title: string;
  description: string;
  requestedAt: Date;
}

export interface Comment {
  id: string;
  soundId: string;
  parentId?: string;
  text: string;
  likes: number;
  createdAt: Date;
}

export interface Playlist {
  id: string;
  name: string;
  soundIds: string[];
  createdAt: Date;
}

export type Page =
  | 'home'
  | 'music'
  | 'favorites'
  | 'my_songs'
  | 'rights'
  | 'telegram'
  | 'search'
  | 'settings';

export interface PlayerState {
  currentSound: Sound | null;
  isPlaying: boolean;
  progress: number;
  volume: number;
  queue: Sound[];
  shuffle: boolean;
  repeat: boolean;
  currentTime: number;
  currentIndex: number;
}
