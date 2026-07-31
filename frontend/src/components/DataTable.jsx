export default function DataTable({
  columns,
  children,
  maxHeight = "65vh",
}) {
  return (
    <div className="data-table-shell section-card table-wrap">
      <div className="data-table-scroll" style={{ maxHeight }}>
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}
