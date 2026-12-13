import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, LabelList } from 'recharts';
import { useApi } from '../hooks';
import { Card, ChartBox, Loading, ErrorBox, Stars } from '../components/ui.jsx';
import { dateStr, num, compactNum, short, translatePtReview } from '../utils';

const SCORE_COLORS = { 1: '#ef4444', 2: '#f97316', 3: '#f59e0b', 4: '#84cc16', 5: '#10b981' };

export default function Reviews() {
  const [score, setScore] = useState('');
  const dist = useApi('/analytics/review-distribution');
  const recent = useApi('/analytics/recent-reviews', { score, limit: 20 });

  const total = dist.data?.reduce((s, d) => s + d.count, 0) || 0;
  const weightedSum = dist.data?.reduce((s, d) => s + d.score * d.count, 0) || 0;
  const avgScore = total ? (weightedSum / total).toFixed(2) : null;
  const highCount = dist.data?.filter((d) => d.score >= 4).reduce((s, d) => s + d.count, 0) || 0;
  const highShare = total ? ((highCount / total) * 100).toFixed(1) : null;

  const chartData = (dist.data || []).map((d) => ({
    ...d,
    pctLabel: total ? `${((d.count / total) * 100).toFixed(1)}%` : '0%',
  }));

  return (
    <>
      <div className="page-head"><h1>Customer feedback</h1></div>
      <div className="grid-2">
        <Card
          title={`Score distribution (${num(total)} reviews)`}
          subtitle="Click a bar to filter comments by star rating"
        >
          <ChartBox state={dist}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="score" tickFormatter={(s) => `${s}★`} />
                <YAxis fontSize={12} tickFormatter={compactNum} />
                <Tooltip formatter={(v) => [`${num(v)} (${total ? Math.round((v / total) * 100) : 0}%)`, 'Reviews']} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} onClick={(d) => setScore(String(d.score))} cursor="pointer">
                  {chartData.map((d) => <Cell key={d.score} fill={SCORE_COLORS[d.score]} />)}
                  <LabelList dataKey="pctLabel" position="top" fontSize={11} fill="#374151" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
          {total > 0 && (
            <div className="review-stats">
              <div className="review-stat">
                <div className="review-stat-label">Average score</div>
                <div className="review-stat-val">{avgScore} ★</div>
              </div>
              <div className="review-stat">
                <div className="review-stat-label">4–5 star reviews</div>
                <div className="review-stat-val">{highShare}%</div>
              </div>
            </div>
          )}
        </Card>

        <Card
          title="Recent comments"
          subtitle="Original comments are in Portuguese (dataset language) with English translations below"
          actions={
            <select value={score} onChange={(e) => setScore(e.target.value)}>
              <option value="">All scores</option>
              {[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} stars</option>)}
            </select>
          }
        >
          {recent.loading && !recent.data ? <Loading /> : <ErrorBox error={recent.error} />}
          <div className="review-list">
            {recent.data?.map((r) => {
              const ptText = [r.review.title, r.review.comment].filter(Boolean).join(' — ');
              const enText = translatePtReview(ptText);
              const gtUrl = `https://translate.google.com/?sl=pt&tl=en&text=${encodeURIComponent(ptText)}`;
              return (
                <div className="review" key={r.orderId}>
                  <div className="row between">
                    <Stars score={r.review.score} />
                    <span className="muted small">{dateStr(r.review.createdAt)} · order {short(r.orderId)}</span>
                  </div>
                  {r.review.title && <b>{r.review.title}</b>}
                  <p>{r.review.comment}</p>
                  <div className="review-translation">
                    <span><b>Translation:</b> {enText}</span>
                    <a href={gtUrl} target="_blank" rel="noreferrer">Google Translate ↗</a>
                  </div>
                </div>
              );
            })}
            {recent.data && !recent.data.length && <div className="muted pad">No comments</div>}
          </div>
        </Card>
      </div>
    </>
  );
}
