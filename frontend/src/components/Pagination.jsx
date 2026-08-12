import { useTranslation } from "react-i18next";

export default function Pagination({
  page,
  totalPages,
  onPrev,
  onNext,
}) {
  const { t } = useTranslation();
  return (
    <div className="d-flex justify-content-end align-items-center mt-3 gap-3">
      <button
        className="btn btn-outline-secondary btn-sm"
        disabled={page === 1}
        onClick={onPrev}
      >
        {t("comp.pagination_prev")}
      </button>
      <strong className="text-secondary">
        {page} / {totalPages}
      </strong>
      <button
        className="btn btn-outline-secondary btn-sm"
        disabled={page === totalPages}
        onClick={onNext}
      >
        {t("comp.pagination_next")}
      </button>
    </div>
  );
}
