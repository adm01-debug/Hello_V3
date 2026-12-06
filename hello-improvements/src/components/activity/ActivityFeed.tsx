export function ActivityFeed({ activities }: any) {
  return <div>{activities.map((a: any) => <div key={a.id}>{a.text}</div>)}</div>
}
