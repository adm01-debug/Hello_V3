import { TooltipWrapper } from './TooltipWrapper'

export function Tooltip({ children, content }: { children: React.ReactNode; content: string }) {
  return <TooltipWrapper content={content}>{children}</TooltipWrapper>
}
