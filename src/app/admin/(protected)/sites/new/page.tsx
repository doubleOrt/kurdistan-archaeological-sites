import SiteEditorForm from "@/components/admin/site-editor-form";

export default function NewSitePage() {
  return (
    <div className="p-8">
      <h1 className="font-display text-2xl mb-6">New site</h1>
      <SiteEditorForm />
    </div>
  );
}
