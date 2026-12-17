import { performRequest } from "../../lib/datocms";
import { curateProjects } from "../lib/curated-cases";
import HomeClient from "../components/HomeClient";
import { FAQ_ITEMS } from "../lib/faq";

export const revalidate = 3600;

export const metadata = {
  alternates: { canonical: "/" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

const PAGE_QUERY = `
  query HomeQuery {
    homepage {
      heroEyebrow
      heroHeadline
      aboutIntro
      
      # Stats
      stat1Value
      stat1Label
      stat1Sub
      stat2Value
      stat2Label
      stat2Sub
      stat3Value
      stat3Label
      stat3Sub
      stat4Value
      stat4Label
      stat4Sub

      # Services
      servicesTitle
      servicesSubtitle
      service1Title
      service1Desc
      service1Tags
      service2Title
      service2Desc
      service2Tags
      service3Title
      service3Desc
      service3Tags

      # About
      aboutPortrait {
        url
      }
      aboutBlock1Label
      aboutBlock1Text
      aboutBlock2Label
      aboutBlock2Text
      aboutBlock3Label
      aboutBlock3Text
      aboutBlock4Label
      aboutBlock4Text
      aboutClients

      # Process
      processTitle
      processStep1Name
      processStep1Desc
      processStep2Name
      processStep2Desc
      processStep3Name
      processStep3Desc

      # CTA
      ctaBackdrop
      ctaEyebrow
      ctaTitle
      ctaEmail
      ctaLinkedin
      # Footer
      footerTagline
      footerLocation
      footerCopyright
    }
    allProjects(first: 100, orderBy: position_ASC) {
      title
      slug
      client
      projectType
      introText
      coverImage {
        url
      }
      categories {
        name
      }
    }
    allTestimonials {
      quote
      authorName
      authorRole
      authorAvatarLetter
    }
    allPackages(orderBy: positionOrder_ASC) {
      id
      name
      tagline
      priceLabel
      duration
      isFeatured
      positionOrder
      features {
        ... on FeatureItemRecord {
          id
          feature
        }
      }
    }
  }
`;

export default async function Home() {
  let homepage = null;
  let projects = [];
  let testimonials = [];
  let packages = [];

  try {
    const res = await performRequest({ query: PAGE_QUERY });
    const data = res?.data || null;
    homepage = data?.homepage || null;
    projects = data?.allProjects || [];
    testimonials = data?.allTestimonials || [];
    packages = data?.allPackages || [];
  } catch (e) {
    console.error("Home page query error:", e);
  }

  const curatedProjects = curateProjects(projects);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <HomeClient homepage={homepage} projects={curatedProjects} testimonials={testimonials} packages={packages} />
    </>
  );
}
