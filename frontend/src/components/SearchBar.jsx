import { useTranslation } from "react-i18next";

export default function SearchBar({
  value,
  onChange,
  placeholder,
}) {
  const { t } = useTranslation();
  const ph = placeholder ?? t("comp.searchbar_placeholder");
  return (
    <input
      className="form-control search-input"
      type="search"
      placeholder={ph}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ph}
      style={{
        width: "min(100%, 300px)",
      }}
    />
  );
}
