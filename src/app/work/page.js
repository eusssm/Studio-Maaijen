import { performRequest } from "../../../lib/datocms";
import { curateProjects } from "../../lib/curated-cases";
import WorkOverviewClient from "../../components/WorkOverviewClient";

export const revalidate = 3600;

export const metadata = {
  alternates: { canonical: '/work' },
  title: "Werk",
  description: "Alle projecten van Studio Maaijen: UX/UI design, merkidentiteiten en video.",
};

const WORK_PAGE_QUERY = `
  query WorkPageQuery {
    homepage {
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
  }
`;

export default async function WorkPage() {
  let homepage = null;
  let projects = [];
  try {
    const res = await performRequest({ query: WORK_PAGE_QUERY });
    projects = res?.data?.allProjects || [];
    homepage = res?.data?.homepage || null;
  } catch (e) {
    console.error("Work page query error:", e);
  }

  const curatedProjects = curateProjects(projects);

  return <WorkOverviewClient projects={curatedProjects} homepage={homepage} />;
}
