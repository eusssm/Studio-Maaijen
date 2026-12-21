import './susan.css';
import SilkBackdrop from '../../components/susan/SilkBackdrop';
import TwelveTurnsBoxHero from '../../components/susan/TwelveTurnsBoxHero';

const VOUCHER_PDF_URL = 'https://drive.google.com/file/d/1Fq8fEC4dKSXIeCKGphHMhoDvhFJ-Z5fV/view';

export default function SusanGiftPage() {
  return (
    <main className="susan-page">
      <SilkBackdrop />
      <div className="susan-vignette" aria-hidden="true" />
      <TwelveTurnsBoxHero pdfUrl={VOUCHER_PDF_URL} />
    </main>
  );
}
