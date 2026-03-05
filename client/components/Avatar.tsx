import React from 'react';

interface AvatarProps {
  src?: string;
  alt?: string;
  username?: string;
  size?: 'small' | 'medium' | 'large';
  className?: string;
  onClick?: () => void;
}

export default function Avatar({
  src,
  alt = 'Avatar',
  username,
  size = 'medium',
  className = '',
  onClick
}: AvatarProps) {
  const getDefaultAvatar = () => {
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${username || 'default'}`;
  };

  const sizeClasses = {
    small: 'w-8 h-8',
    medium: 'w-10 h-10 md:w-12 md:h-12',
    large: 'w-24 h-24 md:w-32 md:h-32'
  };

  return (
    <div
      className={`${sizeClasses[size]} rounded-full overflow-hidden ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      <img
        src={src || getDefaultAvatar()}
        alt={alt}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </div>
  );
}
