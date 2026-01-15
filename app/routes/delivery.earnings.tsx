import type { Route } from './+types/delivery.earnings';
import { callTrpc } from '~/utils/trpc.server';
import { EarningsChart } from '~/components/delivery/EarningsChart';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { DollarSign, TrendingUp, Target, Award } from 'lucide-react';
import { useState } from 'react';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const earningsSummary = await caller.deliveryPartner.getEarningsSummary({ period: 'daily' });
  return { earningsSummary };
}

export default function DeliveryEarnings({ loaderData }: Route.ComponentProps) {
  const { earningsSummary } = loaderData;
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Earnings Summary</h1>
          <p className="text-slate-400">Track your income and payouts</p>
        </div>

        {/* Period Selector */}
        <div className="flex gap-2 bg-slate-800/50 p-1 rounded-lg">
          {['daily', 'weekly', 'monthly'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p as any)}
              className={`px-4 py-2 rounded transition-colors capitalize text-sm font-medium ${
                period === p
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Main Earnings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-1">Total Earnings</p>
                <p className="text-3xl font-bold text-emerald-400">
                  ${earningsSummary.totalEarnings.toFixed(2)}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <DollarSign className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-1">Base Earnings</p>
                <p className="text-3xl font-bold text-cyan-400">
                  ${earningsSummary.baseEarnings.toFixed(2)}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-cyan-500/20">
                <Target className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-1">Tips</p>
                <p className="text-3xl font-bold text-orange-400">
                  ${earningsSummary.tips.toFixed(2)}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-orange-500/20">
                <TrendingUp className="w-5 h-5 text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-1">Bonuses</p>
                <p className="text-3xl font-bold text-purple-400">
                  ${earningsSummary.bonuses.toFixed(2)}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Award className="w-5 h-5 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Earnings Chart */}
      <EarningsChart data={earningsSummary.chartData} title={`${period.charAt(0).toUpperCase() + period.slice(1)} Earnings Trend`} />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white">Performance Metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-slate-400 mb-1">Total Deliveries</p>
              <p className="text-2xl font-bold text-white">{earningsSummary.deliveryCount}</p>
            </div>

            <div>
              <p className="text-sm text-slate-400 mb-1">Average Per Delivery</p>
              <p className="text-2xl font-bold text-cyan-400">
                ${earningsSummary.averagePerDelivery.toFixed(2)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white">Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-slate-400">Base Pay</p>
              <p className="font-semibold text-white">
                {earningsSummary.totalEarnings > 0
                  ? ((earningsSummary.baseEarnings / earningsSummary.totalEarnings) * 100).toFixed(0)
                  : 0}
                %
              </p>
            </div>

            <div className="flex justify-between items-center">
              <p className="text-sm text-slate-400">Tips</p>
              <p className="font-semibold text-orange-400">
                {earningsSummary.totalEarnings > 0
                  ? ((earningsSummary.tips / earningsSummary.totalEarnings) * 100).toFixed(0)
                  : 0}
                %
              </p>
            </div>

            <div className="flex justify-between items-center">
              <p className="text-sm text-slate-400">Bonuses</p>
              <p className="font-semibold text-purple-400">
                {earningsSummary.totalEarnings > 0
                  ? ((earningsSummary.bonuses / earningsSummary.totalEarnings) * 100).toFixed(0)
                  : 0}
                %
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Payouts */}
      <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur overflow-hidden">
        <CardHeader>
          <CardTitle className="text-white">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {earningsSummary.recentPayouts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-900/30">
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Base</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Tip</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Bonus</th>
                    <th className="px-6 py-4 text-right text-xs font-medium text-slate-400">Total</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30">
                  {earningsSummary.recentPayouts.map((payout) => (
                    <tr key={payout.id} className="hover:bg-slate-700/20 transition-colors">
                      <td className="px-6 py-4 text-sm text-slate-300">
                        {new Date(payout.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-300">
                        ${payout.base.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-sm text-orange-400">
                        ${payout.tip.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-sm text-purple-400">
                        ${payout.bonus.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right text-sm font-semibold text-emerald-400">
                        ${payout.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                            payout.status === 'paid'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : payout.status === 'pending'
                                ? 'bg-yellow-500/20 text-yellow-400'
                                : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {payout.status.charAt(0).toUpperCase() + payout.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center">
              <DollarSign className="w-12 h-12 text-slate-600 mx-auto mb-3 opacity-50" />
              <p className="text-slate-400">No transactions yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
