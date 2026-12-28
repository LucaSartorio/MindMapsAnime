import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { HOME_DISCOVER_ID, HOME_MULTIVERSE_ID, HOME_WORLDS_ID } from '@/seo/paths';
import { HeroSection } from './HeroSection';
import { StatsBand } from './StatsBand';
import { WorldCatalog } from './WorldCatalog';
import { MultiverseSection } from './MultiverseSection';
import { DiscoverSection } from './DiscoverSection';
import { Seo } from '@/components/seo/Seo';

/** Ordine V15: Hero → statistiche → catalogo → Multiverso → Discover → footer. */
export function HomePage() {
  const location = useLocation();
  // Il router non scorre alle ancore: footer e bottom bar puntano alle sezioni mondi e Discover.
  useEffect(() => {
    const id = [HOME_WORLDS_ID, HOME_MULTIVERSE_ID, HOME_DISCOVER_ID].find((anchor) => location.hash === `#${anchor}`);
    const heading = id ? document.getElementById(id) : null;
    if (!heading) return;
    heading.scrollIntoView({ block: 'start' });
    // Sposta anche il punto di partenza del Tab: da tastiera si prosegue dalla sezione, non dall'header.
    heading.focus({ preventScroll: true });
  }, [location.key, location.hash]);

  return (
    <div>
      <Seo />
      <HeroSection />
      <StatsBand />
      <WorldCatalog />
      <MultiverseSection />
      <DiscoverSection />
    </div>
  );
}
