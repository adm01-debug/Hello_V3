export function FileBrowser({ files }: any) {
  return <div className="file-list">{files.map((f: any) => <div key={f.id}>{f.name}</div>)}</div>
}
