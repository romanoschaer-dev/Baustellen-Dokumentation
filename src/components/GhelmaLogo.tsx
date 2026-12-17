import React from 'react';

interface GhelmaLogoProps {
  size?: 'sm' | 'md';
}

export const GhelmaLogo: React.FC<GhelmaLogoProps> = ({ size = 'md' }) => {
  const dim = size === 'sm' ? 'w-12 h-12' : 'w-14 h-14';

  return (
    <img
      src="/assets/aistudio/image_15b2b63c.png"
      alt="Ghelma Spezialtiefbau"
      className={`${dim} object-contain select-none shrink-0`}
    />
  );
};
