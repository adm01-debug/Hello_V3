export function CommentList({ comments }: any) {
  return <div className="space-y-4">{comments.map((c: any) => <div key={c.id}>{c.text}</div>)}</div>
}
