export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-12 w-12">
          <div className="absolute inset-0 animate-spin rounded-full border-2 border-white/10 border-t-accent-400" />
        </div>
        <p className="text-sm tracking-widest text-frost-400 uppercase">Loading</p>
      </div>
    </div>
  );
}
