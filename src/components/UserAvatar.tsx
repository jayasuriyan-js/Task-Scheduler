import React, { useState } from 'react';
import { getInitials } from '../utils/format';

interface UserAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const UserAvatar: React.FC<UserAvatarProps> = ({ name, src, size = 'md' }) => {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'sm' ? 'w-7 h-7 text-[11px]' : size === 'lg' ? 'w-11 h-11 text-sm' : 'w-8 h-8 text-xs';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dims} rounded-full object-cover object-top ring-1 ring-slate-900/10 dark:ring-white/15 shrink-0`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${dims} rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-white font-semibold flex items-center justify-center shrink-0 ring-1 ring-white/20`}
    >
      {getInitials(name)}
    </div>
  );
};
