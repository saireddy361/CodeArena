export default function Pagination({
  page,
  totalPages,
  onPrev,
  onNext,
}) {
  return (
    <div className="d-flex justify-content-end align-items-center mt-3 gap-3">
      <button
        className="btn btn-outline-primary"
        disabled={page === 1}
        onClick={onPrev}
      >
        Previous
      </button>
      <strong>
        {page} / {totalPages}
      </strong>
      <button
        className="btn btn-outline-primary"
        disabled={page === totalPages}
        onClick={onNext}
      >
        Next
      </button>
    </div>
  );
}
