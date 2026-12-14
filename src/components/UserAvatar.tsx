'use client';

import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  fallbackText?: string;
  sizeClassName?: string;
  textClassName?: string;
  className?: string;
  bordered?: boolean;
}

/**
 * Renders a user avatar with `no-referrer` (required for Google profile photos)
 * and falls back cleanly to initials if the remote image fails to load.
 */
export function UserAvatar({
  src,
  name,
  fallbackText,
  sizeClassName = 'h-7 w-7',
  textClassName = 'text-xs',
  className = '',
  bordered = true,
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const displayName = (name || 'User').trim() || 'User';
  const initials = (fallbackText || displayName.charAt(0)).toUpperCase();
  const borderClass = bordered ? 'border-2' : '';

  if (cleanSrc && !failed) {
    return (
      <img
        src={cleanSrc}
        alt={displayName}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        onLoad={(e) => {
          if (e.currentTarget.naturalWidth === 0) {
            setFailed(true);
          }
        }}
        className={`rounded-full object-cover ${borderClass} ${sizeClassName} ${className}`.trim()}
        style={bordered ? { borderColor: 'var(--primary)' } : undefined}
      />
    );
  }

  return (
    <span
      className={`flex items-center justify-center rounded-full font-extrabold text-white ${borderClass} ${sizeClassName} ${textClassName} ${className}`.trim()}
      style={{
        background: 'var(--primary)',
        ...(bordered ? { borderColor: 'var(--primary)' } : {}),
      }}
    >
      {initials}
    </span>
  );
}
