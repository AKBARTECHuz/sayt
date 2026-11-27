export default function LoadingGallery() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="skeleton h-4 w-40" />
      <div className="skeleton mt-4 h-10 w-2/3 max-w-lg" />
      <div className="skeleton mt-3 h-4 w-full max-w-xl" />
      <div className="mt-8 flex gap-2">
        <div className="skeleton h-11 flex-1" />
        <div className="skeleton h-11 w-11" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="skeleton hidden h-72 lg:block" />
        <div className="grid-cards">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-2xl border border-border">
              <div className="skeleton aspect-[16/10] rounded-none" />
              <div className="flex flex-col gap-2 p-4">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
