import { permanentRedirect } from 'next/navigation';

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
}) {
  const report = decodeURIComponent((await params).report);
  const query = (await searchParams).tag;
  const tag = Array.isArray(query) ? query[0] : query;
  permanentRedirect(
    `/rec/${encodeURIComponent(report)}${tag ? `?tag=${encodeURIComponent(tag)}` : ''}`,
  );
}
