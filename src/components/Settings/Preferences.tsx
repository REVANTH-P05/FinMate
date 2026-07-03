import React, { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { Settings, User, Moon, Sun, Save, Loader2, RefreshCw } from 'lucide-react'

const CURRENCIES = [
  { symbol: '₹', code: 'INR', name: 'Indian Rupee' },
  { symbol: '$', code: 'USD', name: 'US Dollar' },
  { symbol: '€', code: 'EUR', name: 'Euro' },
  { symbol: '£', code: 'GBP', name: 'British Pound' }
]

export const Preferences: React.FC = () => {
  const { user } = useAuth()
  const [fullName, setFullName] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('theme') as 'light' | 'dark') || 'dark'
  )
  
  // Notification states
  const [notifyWeekly, setNotifyWeekly] = useState(true)
  const [notifyBudget, setNotifyBudget] = useState(true)
  const [notifyStreak, setNotifyStreak] = useState(true)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    fetchProfileData()
  }, [])

  const fetchProfileData = async () => {
    if (!user) return
    setLoading(true)
    setErrorMsg(null)

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) {
      console.error(error)
      setErrorMsg('Could not read user profile properties')
    } else if (data) {
      setFullName(data.full_name || '')
      setCurrency(data.currency || 'INR')
    }
    setLoading(false)
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    // 1. Update Profile Table
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        currency: currency
      })
      .eq('id', user.id)

    // 2. Update User Metadata
    const { error: metaError } = await supabase.auth.updateUser({
      data: { full_name: fullName }
    })

    if (profileError || metaError) {
      setErrorMsg(profileError?.message || metaError?.message || 'Failed to update preferences')
    } else {
      setSuccessMsg('Settings saved successfully!')
      fetchProfileData()
    }
    setSaving(false)
  }

  // Toggle Dark Mode natively
  const toggleDarkMode = () => {
    const isDark = document.documentElement.classList.contains('dark')
    if (isDark) {
      document.documentElement.classList.remove('dark')
      setTheme('light')
      localStorage.setItem('theme', 'light')
    } else {
      document.documentElement.classList.add('dark')
      setTheme('dark')
      localStorage.setItem('theme', 'dark')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage currency symbols, display themes, and email triggers</p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-green-500/15 border border-green-500/30 text-green-400 text-sm font-medium">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center py-20 gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm">Opening settings panel...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Account & Profile Details */}
            <div className="glass-panel p-6 rounded-2xl space-y-5 glow-secondary">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <User className="w-5 h-5 text-primary" /> Account Profile
              </h3>
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Arjun Kumar"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl outline-none glass-input text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                      Preferred Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl outline-none glass-input text-sm"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code} className="bg-card text-foreground">
                          {c.symbol} — {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    Registered Email (Read Only)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full px-4 py-2.5 rounded-xl text-muted-foreground outline-none bg-secondary/40 border border-border text-sm cursor-not-allowed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-primary hover:bg-purple-600 text-white font-bold py-2.5 px-5 rounded-xl text-sm shadow transition-colors flex items-center justify-center gap-1.5"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Save Preferences
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Email Notifications triggers */}
            <div className="glass-panel p-6 rounded-2xl space-y-4">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" /> Email Notifications
              </h3>
              
              <div className="space-y-3">
                <label className="flex items-center gap-3.5 p-3 rounded-xl hover:bg-secondary transition-colors cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyWeekly}
                    onChange={(e) => setNotifyWeekly(e.target.checked)}
                    className="w-4 h-4 rounded accent-primary bg-secondary border border-border"
                  />
                  <div>
                    <h5 className="text-xs font-bold text-foreground">Weekly Summary Report</h5>
                    <p className="text-[10px] text-muted-foreground">Receive a weekly breakdown of spent amounts vs stipend</p>
                  </div>
                </label>

                <label className="flex items-center gap-3.5 p-3 rounded-xl hover:bg-secondary transition-colors cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyBudget}
                    onChange={(e) => setNotifyBudget(e.target.checked)}
                    className="w-4 h-4 rounded accent-primary bg-secondary border border-border"
                  />
                  <div>
                    <h5 className="text-xs font-bold text-foreground">Monthly Budget Alert</h5>
                    <p className="text-[10px] text-muted-foreground">Get notified when you hit 75% or exceed budget targets</p>
                  </div>
                </label>

                <label className="flex items-center gap-3.5 p-3 rounded-xl hover:bg-secondary transition-colors cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyStreak}
                    onChange={(e) => setNotifyStreak(e.target.checked)}
                    className="w-4 h-4 rounded accent-primary bg-secondary border border-border"
                  />
                  <div>
                    <h5 className="text-xs font-bold text-foreground">Logging Streak Milestones</h5>
                    <p className="text-[10px] text-muted-foreground">Unlock custom achievement badges for daily checkins</p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Theme controls sidebar */}
          <div className="space-y-6">
            <div className="glass-panel p-6 rounded-2xl space-y-4">
              <h3 className="text-base font-bold text-foreground">Display Theme</h3>
              <p className="text-xs text-muted-foreground">Toggle between Light and Dark visual appearances.</p>
              
              <button
                onClick={toggleDarkMode}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-secondary hover:bg-secondary/80 text-xs font-bold transition-all border border-border"
              >
                <span className="flex items-center gap-2">
                  {theme === 'dark' ? (
                    <>
                      <Moon className="w-4 h-4 text-primary" /> Dark Mode
                    </>
                  ) : (
                    <>
                      <Sun className="w-4 h-4 text-yellow-500" /> Light Mode
                    </>
                  )}
                </span>
                <RefreshCw className="w-4 h-4 text-gray-500 animate-spin" style={{ animationDuration: '4s' }} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
