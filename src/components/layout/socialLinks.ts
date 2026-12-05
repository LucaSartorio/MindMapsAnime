import type { ComponentType, SVGProps } from 'react';
import { DiscordIcon, InstagramIcon, XIcon, YouTubeIcon } from './SocialIcons';

/**
 * Link social (Instagram, YouTube, Discord, X): le icone sono sempre visibili. Imposta l'URL reale in `href` per renderle cliccabili;
 * finché resta vuoto l'icona è un placeholder inerte (niente link morto).
 */
export interface SocialLink {
  key: string;
  label: string;
  href: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    key: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/ani_map_verse',
    Icon: InstagramIcon,
  },
  {
    key: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/@AnimeInteractiveWorlds',
    Icon: YouTubeIcon,
  },
  {
    key: 'discord',
    label: 'Discord',
    href: 'https://discord.gg/qS2bz9f5Tx',
    Icon: DiscordIcon,
  },
  {
    key: 'x',
    label: 'X',
    href: 'https://x.com/animapverse',
    Icon: XIcon,
  },
];
