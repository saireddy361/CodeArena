import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { useTranslation } from "react-i18next";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

export default function WeeklyActivityChart() {
  const { t } = useTranslation();

  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue("--color-primary").trim() || "#4F46E5";
  const textMuted = styles.getPropertyValue("--text-muted").trim() || "#94A3B8";
  const border = styles.getPropertyValue("--border-default").trim() || "#E2E8F0";

  const data = {
    labels: [
      t("comp.chart_day_mon"),
      t("comp.chart_day_tue"),
      t("comp.chart_day_wed"),
      t("comp.chart_day_thu"),
      t("comp.chart_day_fri"),
      t("comp.chart_day_sat"),
      t("comp.chart_day_sun"),
    ],
    datasets: [
      {
        label: t("comp.chart_submissions"),
        data: [4, 8, 5, 12, 7, 10, 15],
        tension: 0.4,
        borderColor: primary,
        backgroundColor: `${primary}1F`,
        pointBackgroundColor: primary,
        pointBorderColor: "#fff",
        pointHoverBackgroundColor: primary,
        borderWidth: 2.5,
      },
    ],
  };

  return (
    <Line
      data={data}
      options={{
        responsive: true,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: styles.getPropertyValue("--surface").trim() || "#fff",
            titleColor: styles.getPropertyValue("--text-primary").trim() || "#0F172A",
            bodyColor: styles.getPropertyValue("--text-secondary").trim() || "#475569",
            borderColor: border,
            borderWidth: 1,
            padding: 12,
            cornerRadius: 10,
          },
        },
        scales: {
          x: {
            grid: { color: "transparent" },
            ticks: { color: textMuted },
          },
          y: {
            beginAtZero: true,
            grid: { color: border },
            ticks: { color: textMuted },
          },
        },
      }}
    />
  );
}
