import React, { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Transaction } from '../../types'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area
} from 'recharts'
import {
  TrendingUp,
  Loader2,
  DollarSign,
  Calendar,
  Wallet
} from 'lucide-react'

// Premium colors for Category slices
const COLORS = [
  '#7C3AED', // Violet
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#8B5CF6', // Purple
  '#6B7280'  // Gray
]

export const ChartsView: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAnalyticsData()
  }, [])

  const fetchAnalyticsData = async () => {
    setLoading(true)
    setError(null)
    const { data, error: txError } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: true })

    if (txError) {
      console.error(txError)
      setError('Could not download analytics records')
    } else {
      setTransactions(data || [])
    }
    setLoading(false)
  }

  // --- Process Data for Pie Chart (Category Distribution) ---
  const expenses = transactions.filter((t) => t.type === 'expense')
  const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0)
  
  const categoryData = Object.entries(
    expenses.reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount
      return acc
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))

  // --- Process Data for Line/Area Chart (Daily Expense Trend) ---
  // Group last 30 days
  const getDailyTrendData = () => {
    const dailyMap: Record<string, number> = {}
    
    // Sort transactions by date ascending
    expenses.forEach((tx) => {
      dailyMap[tx.date] = (dailyMap[tx.date] || 0) + tx.amount
    })

    return Object.entries(dailyMap)
      .map(([date, amount]) => ({
        date: date.substring(5), // Show MM-DD format
        amount
      }))
      .slice(-15) // Show last 15 active days
  }

  const dailyTrendData = getDailyTrendData()

  // --- Process Data for Bar Chart (Income vs Expense) ---
  const getIncomeVsExpenseData = () => {
    const monthlyMap: Record<string, { income: number; expense: number }> = {}

    transactions.forEach((tx) => {
      const monthKey = tx.date.substring(0, 7) // Format YYYY-MM
      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { income: 0, expense: 0 }
      }
      if (tx.type === 'income') {
        monthlyMap[monthKey].income += tx.amount
      } else {
        monthlyMap[monthKey].expense += tx.amount
      }
    })

    return Object.entries(monthlyMap).map(([month, data]) => ({
      month,
      income: data.income,
      expense: data.expense
    }))
  }

  const comparisonData = getIncomeVsExpenseData()

  // --- Statistics computations ---
  const largestTx = expenses.length > 0 
    ? [...expenses].sort((a, b) => b.amount - a.amount)[0] 
    : null

  const getHighestSpendingCategory = () => {
    if (categoryData.length === 0) return 'N/A'
    return [...categoryData].sort((a, b) => b.value - a.value)[0].name
  }

  const getDailyAverage = () => {
    if (expenses.length === 0) return 0
    const uniqueDates = new Set(expenses.map((tx) => tx.date)).size
    return uniqueDates > 0 ? totalExpense / uniqueDates : 0
  }

  const getMostUsedPaymentMethod = () => {
    if (expenses.length === 0) return 'N/A'
    const counts = expenses.reduce((acc, curr) => {
      acc[curr.payment_method] = (acc[curr.payment_method] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Analytics</h1>
        <p className="text-muted-foreground text-sm mt-1">Interactive visualizations of your university budget patterns</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center py-20 gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm">Parsing financial datasets...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className="glass-panel p-16 rounded-2xl text-center">
          <p className="text-muted-foreground text-lg">Not enough data to calculate graphs.</p>
          <p className="text-xs text-muted-foreground/80 mt-1">Please log income or expenses in the transactions tab first.</p>
        </div>
      ) : (
        <>
          {/* Key Analytics Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-primary" /> Top Category
              </span>
              <h4 className="text-lg font-bold text-foreground mt-2 truncate">
                {getHighestSpendingCategory()}
              </h4>
            </div>

            <div className="glass-panel p-5 rounded-2xl">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Daily Avg Expense
              </span>
              <h4 className="text-lg font-bold text-foreground mt-2">
                ₹{getDailyAverage().toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </h4>
            </div>

            <div className="glass-panel p-5 rounded-2xl">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-primary" /> Biggest Expense
              </span>
              <h4 className="text-lg font-bold text-foreground mt-2 truncate">
                {largestTx ? `₹${largestTx.amount.toLocaleString()} (${largestTx.category})` : 'N/A'}
              </h4>
            </div>

            <div className="glass-panel p-5 rounded-2xl">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-primary" /> Main Payment Method
              </span>
              <h4 className="text-lg font-bold text-foreground mt-2 truncate">
                {getMostUsedPaymentMethod()}
              </h4>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Category distribution (Pie Chart) */}
            <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between h-[400px]">
              <h3 className="text-base font-bold text-foreground">Expense Distribution</h3>
              <div className="flex-1 w-full relative">
                {categoryData.length === 0 ? (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
                    No expense data.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={85}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }: any) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                      >
                        {categoryData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          color: 'hsl(var(--foreground))'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Daily trend area chart */}
            <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between h-[400px]">
              <h3 className="text-base font-bold text-foreground">Spending Velocity (Last 15 Days)</h3>
              <div className="flex-1 w-full mt-4">
                {dailyTrendData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                    No expense history.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="90%">
                    <AreaChart data={dailyTrendData}>
                      <defs>
                        <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} />
                      <YAxis stroke="#9ca3af" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          color: 'hsl(var(--foreground))'
                        }}
                      />
                      <Area type="monotone" dataKey="amount" stroke="#7C3AED" fillOpacity={1} fill="url(#colorAmt)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Income vs Expenses side-by-side comparison */}
            <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between h-[400px] lg:col-span-2">
              <h3 className="text-base font-bold text-foreground">Income vs Expense Comparison</h3>
              <div className="flex-1 w-full mt-4">
                {comparisonData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                    No cashflow compared yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="90%">
                    <BarChart data={comparisonData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" stroke="#9ca3af" fontSize={11} />
                      <YAxis stroke="#9ca3af" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '8px',
                          color: 'hsl(var(--foreground))'
                        }}
                      />
                      <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} name="Income" />
                      <Bar dataKey="expense" fill="#EF4444" radius={[4, 4, 0, 0]} name="Expense" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
