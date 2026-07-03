import React, { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Transaction } from '../../types'
import { FileText, Download, Loader2, Calendar, DollarSign } from 'lucide-react'

export const ExportPanel: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Selection States
  const [reportType, setReportType] = useState<'weekly' | 'monthly' | 'yearly'>('monthly')
  const [selectedPeriod, setSelectedPeriod] = useState('')

  useEffect(() => {
    fetchReportTransactions()
  }, [])

  // Auto set period on load
  useEffect(() => {
    const d = new Date()
    if (reportType === 'monthly') {
      setSelectedPeriod(`${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`)
    } else if (reportType === 'yearly') {
      setSelectedPeriod(`${d.getFullYear()}`)
    } else {
      // Weekly: get current week range (e.g., start date of the week YYYY-MM-DD)
      const first = d.getDate() - d.getDay() // Sunday
      const start = new Date(d.setDate(first))
      setSelectedPeriod(start.toISOString().split('T')[0])
    }
  }, [reportType])

  const fetchReportTransactions = async () => {
    setLoading(true)
    setError(null)
    const { data, error: txError } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })

    if (txError) {
      console.error(txError)
      setError('Could not fetch report transactions')
    } else {
      setTransactions(data || [])
    }
    setLoading(false)
  }

  // Filter transactions for report range
  const getFilteredTransactions = () => {
    if (!selectedPeriod) return []

    return transactions.filter((tx) => {
      if (reportType === 'monthly') {
        return tx.date.startsWith(selectedPeriod)
      } else if (reportType === 'yearly') {
        return tx.date.startsWith(selectedPeriod)
      } else {
        // Weekly: 7 days starting from selectedPeriod
        const startDate = new Date(selectedPeriod)
        const endDate = new Date(selectedPeriod)
        endDate.setDate(endDate.getDate() + 7)
        const txDate = new Date(tx.date)
        return txDate >= startDate && txDate < endDate
      }
    })
  }

  const reportTxs = getFilteredTransactions()

  const incomeSum = reportTxs
    .filter((t) => t.type === 'income')
    .reduce((acc, curr) => acc + curr.amount, 0)

  const expenseSum = reportTxs
    .filter((t) => t.type === 'expense')
    .reduce((acc, curr) => acc + curr.amount, 0)

  const savings = incomeSum - expenseSum

  // Category summary table mapping
  const categorySummaryMap = reportTxs.reduce((acc, tx) => {
    const key = `${tx.type}-${tx.category}`
    if (!acc[key]) {
      acc[key] = { category: tx.category, type: tx.type, amount: 0, count: 0 }
    }
    acc[key].amount += tx.amount
    acc[key].count += 1
    return acc
  }, {} as Record<string, { category: string; type: string; amount: number; count: number }>)

  const categorySummaryList = Object.values(categorySummaryMap).sort((a, b) => b.amount - a.amount)

  // Export to CSV Function
  const handleExportCSV = () => {
    if (reportTxs.length === 0) return

    // CSV Headers
    const headers = ['Date', 'Type', 'Category', 'Amount (INR)', 'Merchant', 'Payment Method', 'Notes', 'Tags']
    
    // CSV Rows
    const rows = reportTxs.map((tx) => [
      tx.date,
      tx.type,
      tx.category,
      tx.amount,
      tx.merchant || '',
      tx.payment_method,
      tx.notes || '',
      tx.tags ? tx.tags.join(';') : ''
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `FinMate_${reportType}_report_${selectedPeriod}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Reports</h1>
          <p className="text-muted-foreground text-sm mt-1">Export spreadsheets and inspect cashflow breakdowns</p>
        </div>

        {reportTxs.length > 0 && (
          <button
            onClick={handleExportCSV}
            className="bg-primary hover:bg-purple-600 text-white font-semibold py-3 px-5 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99]"
          >
            <Download className="w-5 h-5" />
            Export to CSV
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium">
          {error}
        </div>
      )}

      {/* Report Controls Panel */}
      <div className="glass-panel p-5 rounded-2xl flex flex-col md:flex-row md:items-center gap-6 glow-secondary">
        {/* Toggle Report Type */}
        <div className="flex bg-secondary p-1 rounded-xl shrink-0">
          {(['weekly', 'monthly', 'yearly'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setReportType(type)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all capitalize ${
                reportType === type
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Selected Period Input */}
        <div className="flex-1 flex items-center gap-3">
          <Calendar className="w-5 h-5 text-primary shrink-0" />
          {reportType === 'weekly' && (
            <div className="flex flex-col gap-1 w-full">
              <label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Start Week Date</label>
              <input
                type="date"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full max-w-xs px-4 py-2 rounded-xl outline-none glass-input text-xs"
              />
            </div>
          )}
          {reportType === 'monthly' && (
            <div className="flex flex-col gap-1 w-full">
              <label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Month</label>
              <input
                type="month"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full max-w-xs px-4 py-2 rounded-xl outline-none glass-input text-xs"
              />
            </div>
          )}
          {reportType === 'yearly' && (
            <div className="flex flex-col gap-1 w-full">
              <label className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Year</label>
              <input
                type="number"
                min="2020"
                max="2030"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full max-w-xs px-4 py-2 rounded-xl outline-none glass-input text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center py-20 gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm">Collating ledger entries...</p>
        </div>
      ) : reportTxs.length === 0 ? (
        <div className="glass-panel p-16 rounded-2xl text-center">
          <p className="text-muted-foreground text-lg">No transactions recorded for the selected period.</p>
          <p className="text-xs text-muted-foreground/80 mt-1">Try selecting a different week, month, or year.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Summary Cards */}
          <div className="lg:col-span-1 space-y-6">
            <div className="glass-panel p-6 rounded-2xl glow-primary">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5" /> Net Savings
              </span>
              <h3 className={`text-3xl font-black mt-3 ${savings >= 0 ? 'text-foreground' : 'text-destructive'}`}>
                ₹{savings.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </h3>
              <p className="text-xs text-muted-foreground/80 mt-2">Income minus expenses in range</p>
            </div>

            <div className="glass-panel p-6 rounded-2xl">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider block">Period Income</span>
              <h3 className="text-2xl font-bold mt-2 text-green-600 dark:text-green-400">
                + ₹{incomeSum.toLocaleString('en-IN')}
              </h3>
            </div>

            <div className="glass-panel p-6 rounded-2xl">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider block">Period Expenses</span>
              <h3 className="text-2xl font-bold mt-2 text-foreground">
                - ₹{expenseSum.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="lg:col-span-2 glass-panel p-6 rounded-2xl space-y-4">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Category Breakdown Table
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground font-bold uppercase">
                    <th className="pb-3 text-left">Category</th>
                    <th className="pb-3 text-center">Type</th>
                    <th className="pb-3 text-center">Transactions</th>
                    <th className="pb-3 text-right">Sum</th>
                  </tr>
                </thead>
                <tbody>
                  {categorySummaryList.map((item, index) => (
                    <tr key={index} className="border-b border-border last:border-b-0 hover:bg-secondary transition-colors">
                      <td className="py-3 font-semibold text-foreground">{item.category}</td>
                      <td className="py-3 text-center">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold uppercase ${
                          item.type === 'income' ? 'bg-green-500/10 text-green-600 dark:text-green-400' : 'bg-destructive/10 text-destructive'
                        }`}>
                          {item.type}
                        </span>
                      </td>
                      <td className="py-3 text-center text-muted-foreground font-semibold">{item.count}</td>
                      <td className="py-3 text-right font-bold text-foreground">
                        ₹{item.amount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
