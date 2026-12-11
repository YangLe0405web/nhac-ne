import { useState } from 'react';

export interface PetAvatarPreset {
  id: string; // dạng 'pet:cat'
  name: string;
  emoji: string;
  bg: string;
}

export const PET_AVATARS: PetAvatarPreset[] = [
  { id: 'pet:cat', name: 'Mèo Cam', emoji: '🐱', bg: '#FFE6CC' },
  { id: 'pet:dog', name: 'Cún Corgi', emoji: '🐶', bg: '#FFF0C2' },
  { id: 'pet:rabbit', name: 'Thỏ Trắng', emoji: '🐰', bg: '#FDE2EC' },
  { id: 'pet:panda', name: 'Gấu Trúc', emoji: '🐼', bg: '#E6F4EA' },
  { id: 'pet:fox', name: 'Cáo Nhỏ', emoji: '🦊', bg: '#FFE0D2' },
  { id: 'pet:hamster', name: 'Hamster', emoji: '🐹', bg: '#F3E8FF' },
  { id: 'pet:penguin', name: 'Cánh Cụt', emoji: '🐧', bg: '#DBEAFE' },
  { id: 'pet:frog', name: 'Ếch Xanh', emoji: '🐸', bg: '#D1FAE5' },
];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  sizeClass?: string;
  textClass?: string;
  emojiClass?: string;
  fallbackBg?: string;
  fallbackText?: string;
  className?: string;
}

export function UserAvatar({
  name,
  avatarUrl,
  sizeClass = 'h-10 w-10',
  textClass = 'text-[14px]',
  emojiClass = 'text-[22px]',
  fallbackBg = '#EFEDFD',
  fallbackText = '#5B4FE0',
  className = '',
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const trimmed = avatarUrl?.trim() ?? '';
  const pet = trimmed.startsWith('pet:')
    ? PET_AVATARS.find((p) => p.id === trimmed)
    : undefined;

  if (pet) {
    return (
      <span
        aria-label={pet.name}
        style={{ backgroundColor: pet.bg }}
        className={`flex flex-none items-center justify-center rounded-full select-none ${sizeClass} ${emojiClass} ${className}`}
      >
        {pet.emoji}
      </span>
    );
  }

  if (trimmed && /^https?:\/\//i.test(trimmed) && !imgError) {
    return (
      <img
        src={trimmed}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`flex-none rounded-full object-cover ${sizeClass} ${className}`}
      />
    );
  }

  return (
    <span
      style={{ backgroundColor: fallbackBg, color: fallbackText }}
      className={`flex flex-none items-center justify-center rounded-full font-extrabold select-none ${sizeClass} ${textClass} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
