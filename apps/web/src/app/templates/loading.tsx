export default function LoadingTemplates() {
  return (
    <div className="container-page py-8" aria-busy="true" aria-label="Shablonlar yuklanmoqda">
      <div className="skeleton h-4 w-40" />
      <div className="skeleton mt-4 h-9 w-2/3 max-w-md" />
      <ul className="mt-8 grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <li key={index}>
            <div className="skeleton aspect-video" />
            <div className="skeleton mt-3 h-4 w-3/4" />
            <div className="skeleton mt-2 h-3 w-1/2" />
          </li>
        ))}
      </ul>
    </div>
  );
}
