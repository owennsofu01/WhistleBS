import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ClipboardList, EyeOff, Timer } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/features/auth/AuthContext';
import { foldToTopCategories, useChartTheme } from '@/lib/chartPalette';
import { formatMonth, formatRelative } from '@/lib/format';
import { fetchAnalytics, listReports } from '@/services/reportService';
import { StatTile } from './StatTile';

export const DashboardPage = () => {
  const { user } = useAuth();
  const theme = useChartTheme();

  const analytics = useAsync(fetchAnalytics, []);
  const recent = useAsync(() => listReports({ page: 1, pageSize: 5 }), []);

  if (analytics.error) {
    return <ErrorState message={analytics.error.message} onRetry={analytics.reload} />;
  }

  const summary = analytics.data?.summary;
  const categories = foldToTopCategories(analytics.data?.byCategory ?? []);
  const trend = (analytics.data?.byMonth ?? []).map((m) => ({
    month: formatMonth(m.month),
    count: m.count,
  }));

  const inProgress = summary
    ? summary.submitted + summary.underReview + summary.underInvestigation
    : 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          {user?.role === 'admin' ? 'Organisation overview' : 'Your caseload'}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {user?.role === 'admin'
            ? 'Every case across all departments.'
            : 'Only cases assigned to you are shown.'}
        </p>
      </header>

      {/* Stat tiles, not charts: a single number needs no plot. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {analytics.isLoading
          ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)
          : (
              <>
                <StatTile
                  label="Total cases"
                  value={summary?.total ?? 0}
                  icon={<ClipboardList className="size-4" />}
                />
                <StatTile
                  label="In progress"
                  value={inProgress}
                  icon={<Timer className="size-4" />}
                  tone="warning"
                />
                <StatTile
                  label="Escalated"
                  value={summary?.escalated ?? 0}
                  icon={<AlertTriangle className="size-4" />}
                  tone="danger"
                />
                <StatTile
                  label="Resolved"
                  value={summary?.resolved ?? 0}
                  icon={<CheckCircle2 className="size-4" />}
                  tone="success"
                />
                <StatTile
                  label="Anonymous"
                  value={summary?.anonymous ?? 0}
                  icon={<EyeOff className="size-4" />}
                  className="col-span-2 lg:col-span-1"
                />
              </>
            )}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader as="h2" title="Cases received" description="Last six months." />
          <CardBody>
            {analytics.isLoading ? (
              <Skeleton className="h-64" />
            ) : trend.length === 0 ? (
              <EmptyState title="No cases yet" description="Trend appears once reports arrive." />
            ) : (
              /* A single series: the card title names it, so no legend box. */
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={theme.series[0]} stopOpacity={0.22} />
                      <stop offset="100%" stopColor={theme.series[0]} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  {/* Horizontal rules only — vertical ones add noise without aiding reading. */}
                  <CartesianGrid stroke={theme.grid} vertical={false} />
                  <XAxis
                    dataKey="month"
                    stroke={theme.axis}
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                  />
                  <YAxis
                    stroke={theme.axis}
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    allowDecimals={false}
                    width={44}
                  />
                  <Tooltip
                    cursor={{ stroke: theme.axis, strokeDasharray: '3 3' }}
                    contentStyle={{
                      background: theme.surface,
                      border: `1px solid ${theme.grid}`,
                      borderRadius: 8,
                      color: theme.text,
                      fontSize: 13,
                    }}
                    labelStyle={{ color: theme.text, fontWeight: 600 }}
                    formatter={(value: number) => [value, 'Cases']}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke={theme.series[0]}
                    strokeWidth={2}
                    fill="url(#trendFill)"
                    dot={{ r: 3, strokeWidth: 0, fill: theme.series[0] }}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: theme.surface }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader as="h2" title="Cases by category" description="Across all statuses." />
          <CardBody>
            {analytics.isLoading ? (
              <Skeleton className="h-64" />
            ) : categories.length === 0 ? (
              <EmptyState title="No cases yet" description="Breakdown appears once reports arrive." />
            ) : (
              /*
               * A horizontal bar chart, not a pie. Comparing slice areas is
               * unreliable; comparing bar lengths against a shared baseline is
               * not. Each bar is directly labelled by its category on the axis,
               * so identity never rests on colour alone.
               */
              <ResponsiveContainer width="100%" height={Math.max(200, categories.length * 40)}>
                <BarChart
                  data={categories}
                  layout="vertical"
                  margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
                  barCategoryGap={6}
                >
                  <CartesianGrid stroke={theme.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    stroke={theme.axis}
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    stroke={theme.axis}
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    width={120}
                  />
                  <Tooltip
                    cursor={{ fill: theme.grid, fillOpacity: 0.35 }}
                    contentStyle={{
                      background: theme.surface,
                      border: `1px solid ${theme.grid}`,
                      borderRadius: 8,
                      color: theme.text,
                      fontSize: 13,
                    }}
                    labelStyle={{ color: theme.text, fontWeight: 600 }}
                    formatter={(value: number) => [value, 'Cases']}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={22}>
                    {categories.map((row, index) => (
                      <Cell
                        key={row.category}
                        fill={
                          row.category === 'Other'
                            ? theme.other
                            : theme.series[index % theme.series.length]
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          as="h2"
          title="Recent cases"
          action={
            <Link
              to="/app/cases"
              className="text-sm font-medium text-[var(--brand)] underline underline-offset-4 hover:text-[var(--brand-hover)]"
            >
              View all
            </Link>
          }
        />
        {recent.isLoading ? (
          <CardBody className="space-y-2">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </CardBody>
        ) : recent.error ? (
          <ErrorState message={recent.error.message} onRetry={recent.reload} />
        ) : (recent.data?.items.length ?? 0) === 0 ? (
          <EmptyState
            icon={<ClipboardList className="size-5" />}
            title="No cases assigned"
            description={
              user?.role === 'admin'
                ? 'No reports have been submitted yet.'
                : 'Cases assigned to you will appear here.'
            }
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {recent.data?.items.map((report) => (
              <li key={report.id}>
                <Link
                  to={`/app/cases/${report.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--surface-sunken)]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{report.category}</span>
                    <span className="block text-xs text-[var(--text-muted)]">
                      ···{report.trackingCodeLast4} · {formatRelative(report.createdAt)}
                      {report.assignedOfficerName && ` · ${report.assignedOfficerName}`}
                    </span>
                  </span>
                  <StatusBadge status={report.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
