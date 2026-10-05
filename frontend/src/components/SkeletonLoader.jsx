export default function SkeletonLoader({ type = 'card', count = 1 }) {
  const items = Array.from({ length: count });

  if (type === 'table') {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4 animate-pulse">
        <div className="h-6 bg-gray-200 rounded-lg w-1/4 mb-4"></div>
        {items.map((_, i) => (
          <div key={i} className="h-12 bg-gray-100 rounded-xl w-full"></div>
        ))}
      </div>
    );
  }

  if (type === 'dashboard') {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 bg-gray-200 rounded-3xl w-full"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 bg-gray-100 rounded-2xl"></div>
          <div className="h-44 bg-gray-100 rounded-2xl"></div>
          <div className="h-44 bg-gray-100 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {items.map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3 animate-pulse">
          <div className="h-5 bg-gray-200 rounded-md w-1/3"></div>
          <div className="h-4 bg-gray-100 rounded-md w-2/3"></div>
          <div className="h-10 bg-gray-100 rounded-xl w-full mt-4"></div>
        </div>
      ))}
    </div>
  );
}
