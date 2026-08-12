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
        },
      }}
    />
  );
}
