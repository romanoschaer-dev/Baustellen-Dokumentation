import React from 'react';

interface GhelmaLogoProps {
  size?: 'sm' | 'md';
}

const baseUrl = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const GHELMA_LOGO_SRC = `${baseUrl}assets/aistudio/image_15b2b63c.png`;

export const GhelmaLogo: React.FC<GhelmaLogoProps> = ({ size = 'md' }) => {
  const dim = size === 'sm' ? 'w-12 h-12' : 'w-14 h-14';

  return (
    <img
      src={GHELMA_LOGO_SRC}
      alt="Ghelma Spezialtiefbau"
      className={`${dim} object-contain select-none shrink-0`}
    />
  );
};
