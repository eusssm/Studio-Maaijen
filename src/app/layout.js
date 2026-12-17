import localFont from "next/font/local";
import StudioChatWidget from "../components/StudioChatWidget";

/* Zelf gehoste lettertypes (SIL OFL), zelfde set als de CV-site */
const instrumentSans = localFont({
  variable: "--ff-d",
  display: "swap",
  src: [
    { path: "../fonts/InstrumentSans-Variable.woff2", weight: "400 700", style: "normal" },
    { path: "../fonts/InstrumentSans-Italic-Variable.woff2", weight: "400 700", style: "italic" },
  ],
});

const instrumentSerif = localFont({
  variable: "--ff-serif",
  display: "swap",
  src: [
    { path: "../fonts/InstrumentSerif-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
});

const dmMono = localFont({
  variable: "--ff-mono",
  display: "swap",
  src: [
    { path: "../fonts/DMMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/DMMono-Medium.woff2", weight: "500", style: "normal" },
  ],
});

export const metadata = {
  metadataBase: new URL('https://www.studio-maaijen.nl'),
  openGraph: {
    title: 'Studio Maaijen | UX/UI Design, Merk & Video',
    description: 'Portfolio van Eugène Maaijen, gespecialiseerd in naadloze digitale ervaringen en webdesign.',
    url: 'https://www.studio-maaijen.nl',
    siteName: 'Studio Maaijen',
    locale: 'nl_NL',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Studio Maaijen | UX/UI Design, Merk & Video',
    description: 'Portfolio van Eugène Maaijen, gespecialiseerd in naadloze digitale ervaringen en webdesign.',
  },
  title: { template: '%s | Studio Maaijen', default: 'Studio Maaijen — UX/UI Design, Merk & Video' },
  description: "Eugène Maaijen — UX/UI Designer, Video Editor en Brand Creator gebaseerd in Nederland.",
};


const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": "https://www.studio-maaijen.nl/#studio",
  "name": "Studio Maaijen",
  "description": "Ontwerpstudio in Ridderkerk voor webdesign, UX/UI-design, merkidentiteit en video.",
  "url": "https://www.studio-maaijen.nl",
  "image": "https://www.studio-maaijen.nl/opengraph-image.jpg",
  "email": "info@studio-maaijen.nl",
  "foundingDate": "2013",
  "priceRange": "€€",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Ridderkerk",
    "addressRegion": "Zuid-Holland",
    "addressCountry": "NL"
  },
  "areaServed": ["Ridderkerk", "Rotterdam", "Barendrecht", "Zwijndrecht", "Dordrecht", "Nederland"],
  "knowsAbout": ["Webdesign", "UX/UI-design", "Merkidentiteit", "Videoproductie", "Next.js"],
  "founder": {
    "@type": "Person",
    "name": "Eugène Maaijen",
    "jobTitle": "Founder & Creative Director"
  },
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Websitepakketten",
    "itemListElement": [
      { "@type": "Offer", "name": "Landingspagina", "price": "80", "priceCurrency": "EUR", "description": "€ 80 per maand excl. btw gedurende 12 maanden, daarna € 30 per maand." },
      { "@type": "Offer", "name": "Bedrijfswebsite", "price": "80", "priceCurrency": "EUR", "description": "€ 80 per maand excl. btw gedurende 18 maanden, daarna € 30 per maand." }
    ]
  },
  "sameAs": [
    "https://www.linkedin.com/in/eug%C3%A8ne-maaijen-4b658345/"
  ]
};

export default function RootLayout({ children }) {
  return (
    <html lang="nl" className={`${instrumentSans.variable} ${instrumentSerif.variable} ${dmMono.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
        <StudioChatWidget />
      </body>
    </html>
  );
}
