export default function StatusBadge({ status }) {
  let cls = "secondary";

  switch (status) {
    case "ACCEPTED":
      cls = "success";
      break;
    case "WRONG_ANSWER":
      cls = "danger";
      break;
    case "PENDING":
      cls = "warning";
      break;
    case "COMPILATION_ERROR":
      cls = "dark";
      break;
    default:
      cls = "secondary";
  }

  return <span className={`badge bg-${cls}`}>{status.replaceAll("_", " ")}</span>;
}
