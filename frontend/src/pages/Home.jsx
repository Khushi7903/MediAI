import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Brain, Activity, Stethoscope, BookOpen, ArrowRight, ShieldCheck, Clock, Star } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

const features = [
  { icon: Brain,       title: 'AI Health Assistant', desc: 'Get instant, evidence-based answers to your health questions 24/7 — no waiting room required.' },
  { icon: Activity,    title: 'Symptom Checker',     desc: 'Describe what you are feeling and receive an AI-powered analysis with actionable next steps.' },
  { icon: Stethoscope, title: 'Find Doctors',        desc: 'Browse verified specialists by category and book appointments at your convenience.' },
  { icon: BookOpen,    title: 'Health Articles',     desc: 'Explore and share evidence-based articles written by doctors and health professionals.' },
]

export default function Home() {
  const { user } = useAuth()
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">

      {/* Hero — two-column with image */}
      <section className="bg-gradient-to-br from-teal-50 via-white to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 border-b dark:border-gray-800 py-16 md:py-24 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">

          {/* Left — text */}
          <div>
            <span className="inline-flex items-center gap-1.5 bg-white dark:bg-gray-800 border border-teal-100 dark:border-teal-900/50 text-teal-500 dark:text-teal-400 text-xs font-medium px-3 py-1.5 rounded-full mb-6 shadow-sm">
              <Star className="h-3 w-3 text-teal-500" /> AI-Powered Healthcare
            </span>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 leading-tight mb-5">
              Healthcare that works<br />
              <span className="text-teal-600 dark:text-teal-400">as smart as you do.</span>
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-lg mb-10 leading-relaxed">
              Connect with doctors, check symptoms, and get personalised health insights — all in one intelligent platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              {!user && (
                <Button size="lg" className="font-semibold shadow-sm" asChild>
                  <Link to="/signup">Get started free <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
                </Button>
              )}
              {!user ? (
                <Button size="lg" variant="outline" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
              ) : (
                <Button size="lg" asChild>
                  <Link to={user.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient'}>Go to Dashboard <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
                </Button>
              )}
            </div>
          </div>

          {/* Right — image */}
          <div className="relative hidden md:block">
            <div className="rounded-3xl overflow-hidden shadow-2xl ring-1 ring-black/5">
              <img
                src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=700&q=85"
                alt="Doctor using digital health platform"
                className="w-full h-[440px] object-cover object-center"
              />
            </div>
          </div>

        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-slate-50 dark:bg-gray-900">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-widest mb-2">Everything you need</p>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">One platform, complete care</h2>
            <p className="text-gray-500 dark:text-gray-400 mt-3 max-w-xl mx-auto text-sm leading-relaxed">
              From AI-powered insights to real doctor consultations, we have built every tool you need to take charge of your health.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow group">
                <div className="w-11 h-11 rounded-xl bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5 text-teal-600" />
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-base mb-2">{title}</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="py-10 px-4 border-y border-teal-50 dark:border-gray-800 bg-white dark:bg-gray-950">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-8 text-sm text-teal-600 dark:text-teal-400">
          <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> HIPAA-compliant &amp; secure</span>
          <span className="flex items-center gap-2"><Clock className="h-4 w-4" /> Available 24/7</span>
          <span className="flex items-center gap-2"><Star className="h-4 w-4" /> Trusted by thousands</span>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-teal-50 dark:bg-teal-950/20 border-t border-teal-100 dark:border-teal-900/30">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            {user ? `Welcome back, ${user.full_name || user.email}!` : 'Start your health journey today'}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm leading-relaxed">
            {user
              ? 'Manage your appointments, consult our AI assistant, and stay on top of your health.'
              : 'Join thousands of patients and doctors already using MediConnect to make smarter healthcare decisions.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {!user && (
              <Button size="lg" className="font-semibold" asChild>
                <Link to="/signup">Create free account <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
              </Button>
            )}
            {user ? (
              <Button size="lg" asChild>
                <Link to={user.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient'}>Go to Dashboard <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
              </Button>
            ) : null}
            <Button size="lg" variant="outline" className="border-teal-200 dark:border-teal-700 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/30" asChild>
              <Link to="/articles">Browse articles</Link>
            </Button>
          </div>
        </div>
      </section>

    </div>
  )
}
