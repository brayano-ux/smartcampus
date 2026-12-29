import { Role } from './common.model';

export type Audience = 'ALL' | Role;

export interface AnnouncementRequest {
  title: string;
  content: string;
  audience: Audience;
  pinned: boolean;
  expiresAt: string | null;
}

export interface AnnouncementResponse {
  id: number;
  title: string;
  content: string;
  audience: Audience;
  pinned: boolean;
  authorName: string;
  publishedAt: string;
  expiresAt: string | null;
}

export interface NotificationResponse {
  id: number;
  type: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface UnreadCount {
  count: number;
}
