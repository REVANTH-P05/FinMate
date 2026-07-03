import React, { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Budget, Transaction } from '../../types'
import { TRANSACTION_CATEGORIES } from '../../types'
import { Trash2, Loader2, Sparkles, AlertTriangle } from 'lucide-react'

export const BudgetPlanner: React.FC = () => {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Forms State
  const [totalLimitInput, setTotalLimitInput] = useState('')
  const [categoryLimitInput, setCategoryLimitInput] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(TRANSACTION_CATEGORIES.expense[0])

  useEffect(() => {
    fetchBudgetData()
  }, [selectedMonth])

  const fetchBudgetData = async () => {
    setLoading(true)
    setError(null)

    // 1. Fetch budgets for the month
    const { data: budgetData, error: budgetError } = await supabase
      .from('budgets')
      .select('*')
      .eq('month', selectedMonth)

    // 2. Fetch transactions for the month
    const startDate = `${selectedMonth}-01`
    // Find last day of month
    const [year, month] = selectedMonth.split('-').map(Number)
    const lastDay = new Date(year, month, 0).getDate()
    const endDate = `${selectedMonth}-${lastDay.toString().padStart(2, '0')}`

    const { data: txData, error: txError } = await supabase
      .from('transactions')
      .select('*')
      .eq('type', 'expense')
      .gte('date', startDate)
      .lte('date', endDate)

    if (budgetError || txError) {
      console.error(budgetError || txError)
      setError('Failed to fetch budget metrics')
    } else {
      setBudgets(budgetData || [])
      setTransactions(txData || [])

      // Set input defaults if exists
      const overall = budgetData?.find((b: Budget) => b.category === null)
      setTotalLimitInput(overall ? overall.limit_amount.toString() : '')
    }
    setLoading(false)
  }

  // Calculate spent amounts
  const getSpentForCategory = (catName: string | null) => {
    if (catName === null) {
      // Total monthly spending
      return transactions.reduce((acc, curr) => acc + curr.amount, 0)
    }
    return transactions
      .filter((tx) => tx.category === catName)
      .reduce((acc, curr) => acc + curr.amount, 0)
  }

  const handleSetTotalBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const amount = parseFloat(totalLimitInput)
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid budget amount')
      setSaving(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Authentication required')
      setSaving(true)
      return
    }

    // Upsert overall budget
    const existingOverall = budgets.find((b) => b.category === null)
    let query

    if (existingOverall) {
      query = supabase
        .from('budgets')
        .update({ limit_amount: amount })
        .eq('id', existingOverall.id)
        .select()
    } else {
      query = supabase
        .from('budgets')
        .insert([{ user_id: user.id, month: selectedMonth, category: null, limit_amount: amount }])
        .select()
    }

    const { data, error: submitError } = await query
    if (submitError) {
      setError(submitError.message)
    } else if (data && data[0]) {
      setBudgets((prev) => {
        const filtered = prev.filter((b) => b.category !== null)
        return [data[0] as Budget, ...filtered]
      })
    }
    setSaving(false)
  }

  const handleAddCategoryBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const amount = parseFloat(categoryLimitInput)
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid category budget limit')
      setSaving(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Authentication required')
      setSaving(false)
      return
    }

    // Check if category limit exceeds overall monthly limit
    const overall = budgets.find((b) => b.category === null)
    if (overall && amount > overall.limit_amount) {
      setError('Category budget limit cannot exceed the total monthly budget')
      setSaving(false)
      return
    }

    // Upsert category budget
    const existingCat = budgets.find((b) => b.category === selectedCategory)
    let query

    if (existingCat) {
      query = supabase
        .from('budgets')
        .update({ limit_amount: amount })
        .eq('id', existingCat.id)
        .select()
    } else {
      query = supabase
        .from('budgets')
        .insert([{ user_id: user.id, month: selectedMonth, category: selectedCategory, limit_amount: amount }])
        .select()
    }

    const { data, error: submitError } = await query
    if (submitError) {
      setError(submitError.message)
    } else if (data && data[0]) {
      setBudgets((prev) => {
        const filtered = prev.filter((b) => b.category !== selectedCategory)
        return [...filtered, data[0] as Budget]
      })
      setCategoryLimitInput('')
    }
    setSaving(false)
  }

  const handleDeleteBudget = async (id: string) => {
    const { error: delError } = await supabase.from('budgets').delete().eq('id', id)
    if (delError) {
      setError(delError.message)
    } else {
      setBudgets((prev) => prev.filter((b) => b.id !== id))
    }
  }

  const totalBudget = budgets.find((b) => b.category === null)
  const totalSpent = getSpentForCategory(null)
  const totalRemaining = totalBudget ? totalBudget.limit_amount - totalSpent : 0
  const totalPercent = totalBudget ? Math.min((totalSpent / totalBudget.limit_amount) * 100, 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Budgets</h1>
          <p className="text-muted-foreground text-sm mt-1">Set spending thresholds and manage allowance caps</p>
        </div>
        {/* Month Selector */}
        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="px-4 py-2.5 rounded-xl outline-none glass-input text-sm font-semibold cursor-pointer"
        />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium animate-shake">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center py-20 gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm">Calculating budget summaries...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Budget Card */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-panel p-6 rounded-2xl glow-primary relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Sparkles className="w-20 h-20 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-foreground/90">Total Monthly Budget ({selectedMonth})</h3>

              {totalBudget ? (
                <div className="mt-4 space-y-6">
                  <div className="flex justify-between items-end">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block tracking-wider">Spent</span>
                      <span className="text-3xl font-black text-foreground">
                        ₹{totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-semibold text-muted-foreground block tracking-wider">Limit</span>
                      <span className="text-2xl font-black text-foreground/90">
                        ₹{totalBudget.limit_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-2">
                    <div className="w-full bg-secondary rounded-full h-3 overflow-hidden border border-border">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          totalPercent > 90
                            ? 'bg-destructive'
                            : totalPercent > 75
                            ? 'bg-orange-500'
                            : 'bg-primary'
                        }`}
                        style={{ width: `${totalPercent}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                      <span>{totalPercent.toFixed(0)}% used</span>
                      <span className={totalRemaining < 0 ? 'text-destructive' : 'text-green-400'}>
                        {totalRemaining < 0
                          ? `Over budget by ₹${Math.abs(totalRemaining).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                          : `₹${totalRemaining.toLocaleString('en-IN', { minimumFractionDigits: 2 })} remaining`}
                      </span>
                    </div>
                  </div>

                  {totalPercent > 90 && (
                    <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-xs font-semibold flex items-center gap-2 animate-pulse">
                      <AlertTriangle className="w-4 h-4" />
                      Warning: You have used over 90% of your total budget for this month!
                    </div>
                  )}

                  <button
                    onClick={() => handleDeleteBudget(totalBudget.id)}
                    className="text-xs text-destructive font-semibold hover:underline flex items-center gap-1.5 pt-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Budget Limit
                  </button>
                </div>
              ) : (
                <div className="mt-4 py-8 text-center space-y-4">
                  <p className="text-sm text-muted-foreground">No monthly budget limit has been configured for {selectedMonth}.</p>
                  <form onSubmit={handleSetTotalBudget} className="flex gap-3 max-w-sm mx-auto">
                    <input
                      type="number"
                      required
                      placeholder="Enter limit, e.g. 10000"
                      value={totalLimitInput}
                      onChange={(e) => setTotalLimitInput(e.target.value)}
                      className="flex-1 px-4 py-2.5 rounded-xl outline-none glass-input text-sm"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="bg-primary hover:bg-purple-600 px-5 rounded-xl text-white font-bold text-sm shadow transition-colors flex items-center gap-1 disabled:opacity-50"
                    >
                      {saving && <Loader2 className="w-4 h-4 animate-spin" />} Set Budget
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Category Budgets */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-foreground tracking-tight">Category Limits</h3>
              {budgets.filter((b) => b.category !== null).length === 0 ? (
                <div className="glass-panel p-8 rounded-2xl text-center text-sm text-muted-foreground">
                  No category budget caps configured. Use the form to set caps.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {budgets
                    .filter((b) => b.category !== null)
                    .map((cb) => {
                      const spent = getSpentForCategory(cb.category)
                      const percent = Math.min((spent / cb.limit_amount) * 100, 100)
                      const remaining = cb.limit_amount - spent

                      return (
                        <div key={cb.id} className="glass-panel p-5 rounded-2xl space-y-4 glow-secondary">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-bold text-sm text-foreground">{cb.category}</h4>
                              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider block mt-0.5">
                                Spent: ₹{spent.toLocaleString('en-IN')} / ₹{cb.limit_amount.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <button
                              onClick={() => handleDeleteBudget(cb.id)}
                              className="text-gray-500 hover:text-destructive p-1 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Progress bar */}
                          <div className="space-y-1.5">
                            <div className="w-full bg-secondary rounded-full h-2 overflow-hidden border border-border">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  percent > 90 ? 'bg-destructive' : 'bg-primary'
                                }`}
                                style={{ width: `${percent}%` }}
                              ></div>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold text-muted-foreground">
                              <span>{percent.toFixed(0)}% used</span>
                              <span className={remaining < 0 ? 'text-destructive' : 'text-green-400'}>
                                {remaining < 0 ? 'Exceeded' : `₹${remaining} left`}
                              </span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </div>
          </div>

          {/* Budget Setting Controls Sidebar */}
          <div className="space-y-6">
            {totalBudget && (
              <div className="glass-panel p-6 rounded-2xl space-y-4 glow-secondary">
                <h3 className="text-base font-bold text-foreground">Adjust Total Budget</h3>
                <form onSubmit={handleSetTotalBudget} className="space-y-3">
                  <input
                    type="number"
                    required
                    placeholder="Enter limit, e.g. 15000"
                    value={totalLimitInput}
                    onChange={(e) => setTotalLimitInput(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl outline-none glass-input text-sm"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full bg-primary hover:bg-purple-600 text-white font-bold py-2.5 rounded-xl text-sm shadow transition-colors flex items-center justify-center gap-1.5"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />} Update Limit
                  </button>
                </form>
              </div>
            )}

            <div className="glass-panel p-6 rounded-2xl space-y-4 glow-secondary">
              <h3 className="text-base font-bold text-foreground">Add Category Budget</h3>
              <form onSubmit={handleAddCategoryBudget} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Category</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl outline-none glass-input text-sm"
                  >
                    {TRANSACTION_CATEGORIES.expense.map((cat) => (
                      <option key={cat} value={cat} className="bg-card text-foreground">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">Limit (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 3000"
                    value={categoryLimitInput}
                    onChange={(e) => setCategoryLimitInput(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl outline-none glass-input text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-primary hover:bg-purple-600 text-white font-bold py-2.5 rounded-xl text-sm shadow transition-colors flex items-center justify-center gap-1.5 pt-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />} Set Limit
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
