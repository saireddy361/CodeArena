export default function DataTable({
  columns,
  children,
  maxHeight = "65vh",
}) {
  return (
    <div
      className="section-card table-wrap"
      style={{
        overflow: "hidden",
        padding: 0,
      }}
    >
      <div
        style={{
          maxHeight,
          overflowY: "auto",
          padding: 0,
          background: "var(--surface)",
        }}
      >
        <table className="table table-hover align-middle mb-0">
          <thead
            style={{
              position: "sticky",
              top: 0,
              zIndex: 10,
              background: "var(--surface-2)",
            }}
          >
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
