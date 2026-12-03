import { Alert, Box } from "@mui/material";
import PersonAddAltRounded from "@mui/icons-material/PersonAddAltRounded";
import BoltRounded from "@mui/icons-material/BoltRounded";
import DescriptionRounded from "@mui/icons-material/DescriptionRounded";
import InsightsRounded from "@mui/icons-material/InsightsRounded";
import TodayRounded from "@mui/icons-material/TodayRounded";
import BlockRounded from "@mui/icons-material/BlockRounded";
import { AreaChart, BarChart, BarList } from "./charts";
import { Card, EmptyNotice, ErrorNotice, LoadingRows, StatCard } from "./ui";
import { EVENT_LABELS, formatDay, formatHour, formatNumber } from "./adminUtils";

const grid = (columns) => ({
  display: "grid",
  gap: { xs: 2, sm: 3 },
  gridTemplateColumns: columns,
});

const OverviewSection = ({ overview }) => {
  const { data, error, loading, reload } = overview;

  if (!data && loading) return <LoadingRows rows={4} height={120} label="Loading overview" />;
  if (!data) return <ErrorNotice message={error} onRetry={() => reload()} />;

  const { totals } = data;
  const signups = data.signupsPerDay.map((day) => ({ label: formatDay(day.date), value: day.count }));
  const events = data.eventsPerDay.map((day) => ({ label: formatDay(day.date), value: day.count }));
  const activeUsers = data.eventsPerDay.map((day) => ({ label: formatDay(day.date), value: day.users }));
  const hours = data.busiestHours.map((slot) => ({ label: formatHour(slot.hour), value: slot.count }));
  const byType = data.eventsByType.map((entry) => ({
    label: EVENT_LABELS[entry.type] || entry.type,
    value: entry.count,
  }));
  const busiest = data.busiestHours.reduce((best, slot) => (slot.count > best.count ? slot : best), {
    hour: 0,
    count: 0,
  });
  const hasEvents = totals.events30 > 0;
  const pending = data.indexing?.pending || 0;

  return (
    <Box sx={{ display: "grid", gap: { xs: 2, sm: 3 } }}>
      {error && <ErrorNotice message={error} onRetry={() => reload()} />}
      {pending > 0 && (
        <Alert severity="info">
          Still counting resumes for {formatNumber(pending)} more{" "}
          {pending === 1 ? "account" : "accounts"}. Refresh in a moment for complete totals.
        </Alert>
      )}

      <Box sx={grid({ xs: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", lg: "repeat(6, minmax(0, 1fr))" })}>
        <StatCard label="New, 7 days" value={formatNumber(totals.newUsers7)} icon={<PersonAddAltRounded />} />
        <StatCard label="New, 30 days" value={formatNumber(totals.newUsers30)} icon={<PersonAddAltRounded />} />
        <StatCard label="Active today" value={formatNumber(totals.active1)} icon={<TodayRounded />} />
        <StatCard label="Active, 30 days" value={formatNumber(totals.active30)} icon={<BoltRounded />} />
        <StatCard
          label="With a resume"
          value={formatNumber(totals.usersWithResumes)}
          icon={<DescriptionRounded />}
        />
        <StatCard label="Disabled" value={formatNumber(totals.disabledUsers)} icon={<BlockRounded />} />
      </Box>

      <Box sx={grid({ xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" })}>
        <Card
          title="Sign-ups"
          subtitle={`${formatNumber(totals.newUsers30)} new accounts in the last 30 days`}
          headingId="chart-signups"
        >
          <BarChart data={signups} unit="sign-ups" caption="Sign-ups per day, last 30 days" />
        </Card>
        <Card
          title="Actions per day"
          subtitle={`${formatNumber(totals.events30)} recorded actions in the last 30 days`}
          headingId="chart-events"
        >
          {hasEvents ? (
            <AreaChart data={events} unit="actions" caption="Recorded actions per day, last 30 days" />
          ) : (
            <EmptyNotice icon={<InsightsRounded />} title="No activity recorded yet">
              Actions appear here once people use the updated app.
            </EmptyNotice>
          )}
        </Card>
      </Box>

      {hasEvents && (
        <>
          <Box sx={grid({ xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" })}>
            <Card
              title="People active each day"
              subtitle="Accounts with at least one recorded action"
              headingId="chart-active"
            >
              <BarChart data={activeUsers} unit="people" caption="Active people per day, last 30 days" />
            </Card>
            <Card
              title="Busiest hours"
              subtitle={
                busiest.count
                  ? `Most activity around ${formatHour(busiest.hour)}, in your local time`
                  : "In your local time"
              }
              headingId="chart-hours"
            >
              <BarChart data={hours} unit="actions" caption="Recorded actions by hour of day, last 30 days" />
            </Card>
          </Box>
          <Card title="What people do" subtitle="Recorded actions by type, last 30 days" headingId="chart-types">
            <BarList data={byType} unit="times" caption="Recorded actions by type, last 30 days" />
          </Card>
        </>
      )}
    </Box>
  );
};

export default OverviewSection;
