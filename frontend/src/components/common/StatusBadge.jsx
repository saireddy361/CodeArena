export default function StatusBadge({ status }) {
  let cls = "badge-muted";

  switch (status) {
    case "ACCEPTED":
      cls = "badge-success";
      break;
    case "WRONG_ANSWER":
      cls = "badge-error";
      break;
    case "PENDING":
      cls = "badge-warning";
      break;
    case "COMPILATION_ERROR":
      cls = "badge-muted";
      break;
    default:
      cls = "badge-muted";
  }

  return <span className={`badge ${cls}`}>{status.replaceAll("_", " ")}</span>;
}
