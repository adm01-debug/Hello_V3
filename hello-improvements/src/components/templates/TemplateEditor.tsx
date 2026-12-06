export function TemplateEditor({ template, onChange }: any) {
  return <textarea value={template} onChange={onChange} className="w-full h-64" />
}
