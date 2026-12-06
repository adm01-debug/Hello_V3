export function VersionHistory({ versions }: any) {
  return <div>{versions.map((v: any) => <div key={v.id}>v{v.number}</div>)}</div>
}
