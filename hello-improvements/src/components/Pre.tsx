export function Pre({ children }: { children: string }) {
  return (
    <pre className="overflow-auto rounded-lg bg-muted p-4 font-mono text-sm">
      {children}
    </pre>
  )
}
