// Shown instantly while a dashboard page's server data loads.
// Having this file also lets Next.js prefetch these dynamic routes
// (up to this boundary), so sidebar clicks respond immediately.
export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 rounded-md bg-muted mb-2" />
      <div className="h-4 w-72 rounded-md bg-muted mb-6" />
      <div className="border rounded-lg p-4 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-6 rounded-md bg-muted" />
        ))}
      </div>
    </div>
  );
}
