import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { HOME_WORLDS_ID } from '@/seo/paths';
import { HeroSection } from './HeroSection';
import { StatsBand } from './StatsBand';
import { WorldCatalog } from './WorldCatalog';
import { DiscoverSection } from './DiscoverSection';
import { Seo } from '@/components/seo/Seo';

/** Ordine V15: Hero → statistiche → catalogo → (slot Multiverso, M4) → Discover → footer. */
export function HomePage() {
  const location = useLocation();
  // Il router non scorre alle ancore: footer e bottom bar puntano alla sezione mondi (`homeWorldsPath`).
  useEffect(() => {
    if (location.hash === `#${HOME_WORLDS_ID}`) {
      document.getElementById(HOME_WORLDS_ID)?.scrollIntoView({ block: 'start' });
    }
  }, [location.key, location.hash]);

  return (
    <div>
      <Seo />
      <HeroSection />
      <StatsBand />
      <WorldCatalog />
      <DiscoverSection />
    </div>
  );
}
