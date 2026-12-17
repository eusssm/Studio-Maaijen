import Link from 'next/link';
import './drukklaar.css';
import './mobius-scandi.css';

export const metadata = {
  title: 'Pagina niet gevonden',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="h-root h-subpage m-scandi m-notfound" data-theme="paper">
      <div className="m-notfound-inner">
        <p className="m-notfound-label">Pagina niet gevonden</p>
        <h1 className="m-notfound-title">Deze pagina bestaat niet (meer).</h1>
        <p className="m-notfound-text">
          Misschien is de link verouderd of zit er een typfout in het adres. Je vindt hieronder de weg terug.
        </p>
        <nav className="m-notfound-links" aria-label="Verder naar">
          <Link href="/" className="m-notfound-primary">Naar de homepage →</Link>
          <Link href="/work">Bekijk het werk</Link>
          <Link href="/start">Gratis website-preview</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>
    </main>
  );
}
