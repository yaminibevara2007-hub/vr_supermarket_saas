export default function Loading() {
  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="container mx-auto px-4 lg:px-8">
        
        {/* Breadcrumbs Skeleton */}
        <div className="flex items-center gap-2 mb-8 h-5 w-48 bg-gray-200 animate-pulse rounded"></div>

        {/* Category Header Skeleton */}
        <div className="mb-8 space-y-3">
          <div className="h-10 w-64 bg-gray-200 animate-pulse rounded"></div>
          <div className="h-5 w-32 bg-gray-200 animate-pulse rounded"></div>
        </div>

        {/* Products Grid Skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="aspect-square bg-gray-100 animate-pulse"></div>
              <div className="p-4 space-y-3">
                <div className="h-3 w-16 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-5 w-full bg-gray-200 animate-pulse rounded"></div>
                <div className="flex justify-between items-center pt-2">
                  <div className="h-6 w-16 bg-gray-200 animate-pulse rounded"></div>
                  <div className="h-10 w-10 bg-gray-200 animate-pulse rounded-full"></div>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
