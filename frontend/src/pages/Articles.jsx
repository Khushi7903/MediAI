import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { articlesApi } from '@/services/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Search, Plus, X, BookOpen, Clock, Eye, Stethoscope } from 'lucide-react'

const CATEGORIES = ['All', 'General Health', 'Cardiology', 'Nutrition', 'Mental Health', 'Pediatrics', 'Dermatology', 'Fitness', 'COVID-19', 'Research']

const DEMO_ARTICLES = [
  { id: 1, title: '10 Tips for a Healthier Heart', summary: 'Heart disease remains the leading cause of death globally. Here are 10 evidence-based tips to keep your heart healthy.', category: 'Cardiology', tags: 'heart,health,exercise', author: { full_name: 'Dr. Sarah Johnson', role: 'doctor', specialization: 'Cardiology' }, views: 1245, created_at: '2026-05-10T10:00:00' },
  { id: 2, title: 'Understanding Mental Health in 2026', summary: 'Mental health awareness has grown significantly. Learn about modern approaches to mental wellbeing and when to seek help.', category: 'Mental Health', tags: 'mental,anxiety,wellbeing', author: { full_name: 'Dr. Michael Chen', role: 'doctor', specialization: 'Psychiatry' }, views: 987, created_at: '2026-05-12T14:00:00' },
  { id: 3, title: 'Balanced Diet for Busy Professionals', summary: 'Maintaining a balanced diet with a hectic schedule is challenging but achievable. Practical tips for healthy eating on the go.', category: 'Nutrition', tags: 'diet,nutrition,lifestyle', author: { full_name: 'Alice Rodriguez', role: 'patient' }, views: 754, created_at: '2026-05-15T09:00:00' },
  { id: 4, title: 'AI in Modern Healthcare', summary: 'Artificial intelligence is transforming diagnostics, drug discovery, and patient care. An in-depth look at the current landscape.', category: 'Research', tags: 'AI,technology,medicine', author: { full_name: 'Dr. Emily Park', role: 'doctor', specialization: 'Radiology' }, views: 2100, created_at: '2026-05-18T16:00:00' },
  { id: 5, title: 'Childhood Vaccination Schedule Guide', summary: 'A comprehensive guide for parents on recommended childhood vaccines, schedules, and what to expect.', category: 'Pediatrics', tags: 'vaccines,children,preventive', author: { full_name: 'Dr. James Wilson', role: 'doctor', specialization: 'Pediatrics' }, views: 630, created_at: '2026-05-20T11:00:00' },
  { id: 6, title: 'Managing Stress Through Mindfulness', summary: 'Chronic stress can damage your health. Discover evidence-based mindfulness techniques that actually work.', category: 'Mental Health', tags: 'stress,mindfulness,meditation', author: { full_name: 'Maria Santos', role: 'patient' }, views: 891, created_at: '2026-05-22T08:00:00' },
]

function ArticleCard({ article, onDelete, currentUserId }) {
  const [expanded, setExpanded] = useState(false)
  const initials = article.author?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <Card className="hover:shadow-lg transition-all group border-0 shadow-sm flex flex-col">
      <CardContent className="p-6 flex-1">
        <div className="flex items-start justify-between gap-2 mb-4">
          <Badge variant="secondary" className="text-xs">{article.category || 'General'}</Badge>
          <div className="flex items-center gap-1 text-xs text-gray-400"><Eye className="h-3 w-3" />{article.views || 0}</div>
        </div>
        <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-base mb-3 line-clamp-2 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors">{article.title}</h3>
        <p className={`text-sm text-gray-500 dark:text-gray-400 leading-relaxed ${expanded ? '' : 'line-clamp-3'}`}>{article.summary || article.content?.slice(0, 200)}</p>
        {(article.summary || article.content) && (
          <button onClick={() => setExpanded(!expanded)} className="text-xs text-teal-700 hover:underline mt-1">{expanded ? 'Show less' : 'Read more'}</button>
        )}
        {expanded && article.content && (
          <div className="mt-3 text-sm text-gray-700 dark:text-gray-300 leading-relaxed border-t dark:border-gray-700 pt-3 whitespace-pre-wrap">{article.content}</div>
        )}
      </CardContent>
      <CardFooter className="px-6 pb-6 pt-0 flex items-center justify-between border-t mt-auto pt-4">
        <div className="flex items-center gap-2">
          <Avatar className="h-7 w-7"><AvatarFallback className="bg-gray-100 text-gray-700 text-xs">{initials}</AvatarFallback></Avatar>
          <div>
            <p className="text-xs font-medium text-gray-800 dark:text-gray-200">{article.author?.full_name}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">{article.author?.specialization || article.author?.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(article.created_at).toLocaleDateString()}</span>
          {currentUserId === article.author_id && (
            <button onClick={() => onDelete(article.id)} className="text-xs text-red-500 hover:text-red-700 hover:underline">Delete</button>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}

function CreateArticleModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', content: '', summary: '', category: 'General Health', tags: '', is_published: true })
  const [loading, setLoading] = useState(false)
  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await articlesApi.create(form)
      onCreated()
      onClose()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Write an Article</h2>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div className="space-y-1.5"><Label>Title *</Label><Input name="title" placeholder="Article title…" value={form.title} onChange={handle} required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <select name="category" value={form.category} onChange={handle} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><Label>Tags (comma-separated)</Label><Input name="tags" placeholder="health, tips, wellness" value={form.tags} onChange={handle} /></div>
          </div>
          <div className="space-y-1.5"><Label>Summary</Label><Textarea name="summary" placeholder="A brief summary (shown in listing)…" value={form.summary} onChange={handle} rows={2} /></div>
          <div className="space-y-1.5"><Label>Content *</Label><Textarea name="content" placeholder="Write your full article content here…" value={form.content} onChange={handle} required rows={8} /></div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700" disabled={loading}>{loading ? 'Publishing…' : 'Publish Article'}</Button>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Articles() {
  const { user } = useAuth()
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [showCreate, setShowCreate] = useState(false)

  const fetchArticles = async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (category !== 'All') params.category = category
      const { data } = await articlesApi.list(params)
      setArticles(data)
    } catch {
      setArticles(DEMO_ARTICLES)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchArticles() }, [search, category])

  const handleDelete = async (id) => {
    if (!confirm('Delete this article?')) return
    await articlesApi.delete(id)
    fetchArticles()
  }

  const displayed = articles.length > 0 ? articles : DEMO_ARTICLES

  return (
    <div className="max-w-7xl mx-auto px-6 py-16">
      {showCreate && <CreateArticleModal onClose={() => setShowCreate(false)} onCreated={fetchArticles} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3"><BookOpen className="h-8 w-8 text-gray-600 dark:text-gray-400" />Health Articles</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Expert insights and health stories from our community</p>
        </div>
        {user && (
          <Button className="bg-teal-600 hover:bg-teal-700 gap-2 shrink-0" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" /> Write Article
          </Button>
        )}
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-4 mb-10">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search articles…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${category === cat ? 'bg-teal-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[...Array(6)].map((_, i) => <div key={i} className="h-72 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{displayed.length} articles found</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayed.map((a) => (
              <ArticleCard key={a.id} article={a} onDelete={handleDelete} currentUserId={user?.id} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
