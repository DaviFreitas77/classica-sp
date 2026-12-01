/**
 * Suggest page — /[locale]/suggest
 *
 * Server wrapper: exports generateMetadata for SEO, then re-exports the
 * client form component as the default page export.
 */

import type { Metadata } from "next";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isPt = locale === "pt";
  return {
    title: isPt ? "Sugerir Evento" : "Suggest Event",
    description: isPt
      ? "Conhece um concerto que ainda não está no Clássica SP? Envie sua sugestão!"
      : "Know a concert that isn't on Clássica SP yet? Submit your suggestion!",
    alternates: {
      canonical: `/${locale}/suggest`,
      languages: { pt: "/pt/suggest", en: "/en/suggest" },
    },
  };
}

export { default } from "./_SuggestPage";
