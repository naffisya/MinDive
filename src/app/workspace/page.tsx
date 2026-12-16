import { redirect } from 'next/navigation';

export default async function WorkspaceRedirect({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const { preview } = await searchParams;
  redirect(preview === '1' ? '/dashboard?preview=1' : '/login');
}
