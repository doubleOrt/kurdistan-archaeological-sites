import { notFound } from "next/navigation";
import { getSiteDetail } from "@/lib/server/sites-data";
import SiteEditorForm from "@/components/admin/site-editor-form";
import DeleteSiteButton from "@/components/admin/delete-site-button";

export default async function EditSitePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id)) notFound();

  const site = await getSiteDetail(id);
  if (!site) notFound();

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6 max-w-2xl">
        <h1 className="font-display text-2xl">{site.primaryName}</h1>
        <DeleteSiteButton siteId={site.id} siteName={site.primaryName} />
      </div>
      <SiteEditorForm site={site} />
    </div>
  );
}
