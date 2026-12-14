import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { HOME_DISCOVER_ID, HOME_WORLDS_ID } from '@/seo/paths';
import { HeroSection } from './HeroSection';
import { StatsBand } from './StatsBand';
import { WorldCatalog } from './WorldCatalog';
import { DiscoverSection } from './DiscoverSection';
import { Seo } from '@/components/seo/Seo';

/** Ordine V15: Hero → statistiche → catalogo → (slot Multiverso, M4) → Discover → footer. */
export function HomePage() {
  const location = useLocation();
  // Il router non scorre alle ancore: footer e bottom bar puntano alle sezioni mondi e Discover.
  useEffect(() => {
    const id = [HOME_WORLDS_ID, HOME_DISCOVER_ID].find((anchor) => location.hash === `#${anchor}`);
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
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
