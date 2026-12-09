"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface ReviewsNavigationProps {
  currentPage: number;
  totalPages: number;
  totalReviews: number;
  reviewsPerPage: number;
  title: string;
  prevLabel: string;
  nextLabel: string;
  getPageLabel: (page: number) => string;
  onPrevPage: () => void;
  onNextPage: () => void;
  onPageChange: (page: number) => void;
}

export function ReviewsNavigation({
  currentPage,
  totalPages,
  totalReviews,
  reviewsPerPage,
  title,
  prevLabel,
  nextLabel,
  getPageLabel,
  onPrevPage,
  onNextPage,
  onPageChange,
}: ReviewsNavigationProps) {
  return (
    <>
      {/* Wraps on narrow screens instead of squeezing the pager into a vertical "3 / 3". */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="min-w-0 text-xl font-bold text-gray-900">{title}</h3>

        {totalReviews > reviewsPerPage && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={onPrevPage}
              disabled={currentPage === 1}
              className={`p-2 rounded-full ${
                currentPage === 1
                  ? "text-gray-300 cursor-not-allowed"
                  : "text-gray-700 hover:bg-gray-100 cursor-pointer"
              }`}
              aria-label={prevLabel}
            >
              <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
            </button>

            <span dir="ltr" className="mx-1 whitespace-nowrap text-sm tabular-nums text-gray-600">
              {currentPage} / {totalPages}
            </span>

            <button
              onClick={onNextPage}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-full ${
                currentPage === totalPages
                  ? "text-gray-300 cursor-not-allowed"
                  : "text-gray-700 hover:bg-gray-100 cursor-pointer"
              }`}
              aria-label={nextLabel}
            >
              <ChevronRight className="w-5 h-5 rtl:rotate-180" />
            </button>
          </div>
        )}
      </div>

      {totalReviews > reviewsPerPage && (
        <div className="flex justify-center mt-6 md:hidden">
          <div className="flex gap-2">
            {Array.from({ length: totalPages }).map((_, index) => (
              <button
                key={index}
                onClick={() => onPageChange(index + 1)}
                className={`w-2 h-2 rounded-full cursor-pointer transition-all ${
                  currentPage === index + 1
                    ? "bg-primary w-4"
                    : "bg-gray-300 hover:bg-gray-400"
                }`}
                aria-label={getPageLabel(index + 1)}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
