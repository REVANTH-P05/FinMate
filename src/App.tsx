import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Login } from './components/Auth/Login'
import { Register } from './components/Auth/Register'
import { ForgotPassword } from './components/Auth/ForgotPassword'
import { ResetPassword } from './components/Auth/ResetPassword'
import { Shell } from './components/Layout/Shell'
import { TransactionList } from './components/Transactions/TransactionList'
import { BudgetPlanner } from './components/Budgets/BudgetPlanner'
import { Dashboard } from './components/Dashboard/Dashboard'
import { ChartsView } from './components/Analytics/ChartsView'
import { ExportPanel } from './components/Reports/ExportPanel'
import { Preferences } from './components/Settings/Preferences'
import { ArrowRight, Sparkles, TrendingUp, Shield, Smartphone, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

// Protected Route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-400 text-sm font-medium">Securing session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}




// Premium Public Landing Page
const LandingPage = () => {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white flex flex-col relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-primary/20 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-purple-500/10 rounded-full blur-[150px] pointer-events-none" />

      {/* Landing Navigation Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-5 flex items-center justify-between border-b border-white/5 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
            <span className="font-extrabold text-white text-lg">F</span>
          </div>
          <span className="font-bold text-xl tracking-tight text-white">FinMate</span>
        </div>
        <div>
          {user ? (
            <Link
              to="/dashboard"
              className="bg-primary hover:bg-purple-600 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 inline-flex items-center gap-1.5"
            >
              Go to Dashboard <ArrowUpRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              to="/login"
              className="bg-white/5 hover:bg-white/10 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 inline-flex items-center gap-1"
            >
              Sign In <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 relative z-10 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider mb-6 animate-pulse">
          <Sparkles className="w-4 h-4" /> Student Finance Re-imagined
        </div>
        <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-tight text-white">
          Manage money like a <span className="bg-gradient-to-r from-primary to-purple-400 bg-clip-text text-transparent">pro</span> in college
        </h1>
        <p className="text-gray-400 text-lg md:text-xl mt-6 max-w-2xl">
          FinMate helps college students track expenses, manage custom budgets, paste transaction SMS texts, and build healthy financial awareness. All without the complex corporate jargon.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4">
          <Link
            to={user ? "/dashboard" : "/register"}
            className="bg-primary hover:bg-purple-600 text-white font-bold py-4 px-8 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] text-base"
          >
            Get Started Free
          </Link>
          <a
            href="#features"
            className="bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 font-bold py-4 px-8 rounded-xl transition-all duration-300 hover:scale-[1.02] text-base"
          >
            Learn More
          </a>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-7xl mx-auto w-full px-6 py-24 relative z-10 border-t border-white/5">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">Specifically designed for students</h2>
          <p className="text-gray-400 mt-2">Everything you need, nothing you don't.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="glass-panel p-8 rounded-2xl space-y-4 hover:scale-[1.01] transition-transform">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Rule-Based Insights</h3>
            <p className="text-gray-400 text-sm">Receive smart notifications showing where your allowance is going and get weekly comparative summaries.</p>
          </div>
          <div className="glass-panel p-8 rounded-2xl space-y-4 hover:scale-[1.01] transition-transform">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">UPI / SMS Copy-Paste</h3>
            <p className="text-gray-400 text-sm">Copy the debited text message from your UPI transaction and paste it to log the expense instantly.</p>
          </div>
          <div className="glass-panel p-8 rounded-2xl space-y-4 hover:scale-[1.01] transition-transform">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Full Privacy</h3>
            <p className="text-gray-400 text-sm">Enforced Supabase Row-Level Security ensures that only you can access your financial logs. Zero data sales.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 text-center text-sm text-gray-500 mt-auto">
        <p>&copy; {new Date().getFullYear()} FinMate. Made for students. $0 Budget Project.</p>
      </footer>
    </div>
  )
}

function App() {
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'dark'
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [])

  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected Dashboard/App Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Shell>
                  <Dashboard />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute>
                <Shell>
                  <TransactionList />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/budgets"
            element={
              <ProtectedRoute>
                <Shell>
                  <BudgetPlanner />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <Shell>
                  <ChartsView />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <Shell>
                  <ExportPanel />
                </Shell>
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Shell>
                  <Preferences />
                </Shell>
              </ProtectedRoute>
            }
          />

          {/* Redirect to home by default */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App
