export default function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block rounded-lg bg-strong/10 motion-safe:animate-pulse ${className}`} />
}

export function CardSkeleton({ wrapped }: { wrapped: boolean }) {
  return <div aria-hidden="true" className={`mx-auto flex w-full max-w-[340px] flex-col items-center justify-center gap-5 rounded-2xl border border-line p-6 ${wrapped ? 'min-h-[340px] lg:min-h-[460px]' : 'min-h-[280px] lg:min-h-[370px]'}`}>
    <Skeleton className="h-3 w-1/3" />
    <Skeleton className="h-8 w-3/4" />
    {Array.from({ length: wrapped ? 5 : 3 }, (_, i) =>
      <Skeleton key={i} className={i % 2 ? 'h-4 w-2/3' : 'h-4 w-full'} />)}
  </div>
}

export function FormSkeleton({ wrapped = false }: { wrapped?: boolean }) {
  return <div role="status" className="mx-auto max-w-6xl space-y-5 px-4 py-6">
    <span className="sr-only">{wrapped ? 'Loading Wrapped' : 'Loading Wish'}</span>
    <Skeleton className="h-32" />
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-5 rounded-2xl border border-line p-5">
        <Skeleton className="h-6 w-1/2" />
        {wrapped && <Skeleton className="h-2" />}
        {Array.from({ length: wrapped ? 1 : 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}
        <Skeleton className="h-11 w-36" />
      </div>
      <CardSkeleton wrapped={wrapped} />
    </div>
  </div>
}

export function ListSkeleton({ wall = false }: { wall?: boolean }) {
  return <div role="status" className={wall ? 'columns-1 gap-4 sm:columns-2 lg:columns-3' : 'mt-3'}>
    <span className="sr-only">{wall ? 'Loading posts' : 'Loading places'}</span>
    {Array.from({ length: wall ? 6 : 2 }, (_, i) =>
      <div key={i} aria-hidden="true" className="mb-4 break-inside-avoid space-y-4 rounded-xl border border-line bg-panel p-4">
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-4" />
        {wall && i % 2 === 0 && <Skeleton className="h-4 w-5/6" />}
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className={wall ? 'h-4 w-1/4' : 'h-11 w-3/4'} />
      </div>)}
  </div>
}
