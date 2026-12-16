import SupportArticlePage from '../../../../components/support/SupportArticlePage';

export default async function SupportSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <SupportArticlePage slug={slug} />;
}
