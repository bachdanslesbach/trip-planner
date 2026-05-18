import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { SetupWizard } from '@/components/SetupWizard'
import { ToastProvider } from '@/components/ui/Toast'
import { useMember } from '@/hooks/useMember'
import { useRealtimeSync } from '@/hooks/useItems'
import { useSlotParticipantsRealtime } from '@/hooks/useSlotParticipants'
import { useItemCommentsRealtime } from '@/hooks/useItemComments'
import { useTripConfig, useTripConfigRealtime } from '@/hooks/useTripConfig'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

// Pages chargées au premier rendu (parcours de démarrage)
import { WelcomePage } from '@/pages/WelcomePage'
import { ActivitiesPage } from '@/pages/ActivitiesPage'

// Pages chargées à la demande — chacune devient un chunk JS séparé
// téléchargé seulement quand l'utilisateur navigue dessus.
const SimpleCategoryPage = lazy(() =>
  import('@/pages/SimpleCategoryPage').then((m) => ({ default: m.SimpleCategoryPage })),
)
const GamesPage = lazy(() =>
  import('@/pages/GamesPage').then((m) => ({ default: m.GamesPage })),
)
const IdeasPage = lazy(() =>
  import('@/pages/IdeasPage').then((m) => ({ default: m.IdeasPage })),
)
const AddItemPage = lazy(() =>
  import('@/pages/AddItemPage').then((m) => ({ default: m.AddItemPage })),
)
const SchedulePage = lazy(() =>
  import('@/pages/SchedulePage').then((m) => ({ default: m.SchedulePage })),
)
const PrintSchedulePage = lazy(() =>
  import('@/pages/PrintSchedulePage').then((m) => ({ default: m.PrintSchedulePage })),
)
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const AvoterPage = lazy(() =>
  import('@/pages/AvoterPage').then((m) => ({ default: m.AvoterPage })),
)
const MapPage = lazy(() =>
  import('@/pages/MapPage').then((m) => ({ default: m.MapPage })),
)
const AnalysePage = lazy(() =>
  import('@/pages/AnalysePage').then((m) => ({ default: m.AnalysePage })),
)
const ItemDetailPage = lazy(() =>
  import('@/pages/ItemDetailPage').then((m) => ({ default: m.ItemDetailPage })),
)
const CustomGroupPage = lazy(() =>
  import('@/pages/CustomGroupPage').then((m) => ({ default: m.CustomGroupPage })),
)

function RequireMember({ children }: { children: React.ReactNode }) {
  const { memberId } = useMember()
  if (!memberId) return <Navigate to="/" replace />
  return <>{children}</>
}

function PageFallback() {
  return (
    <div className="px-4 py-8 text-center text-ardoise-soft text-sm" aria-busy="true">
      Chargement…
    </div>
  )
}

function RoutesInner() {
  useRealtimeSync()
  useSlotParticipantsRealtime()
  useItemCommentsRealtime()
  useTripConfigRealtime()
  const { i18n } = useTranslation()

  const { data: config, isLoading } = useTripConfig()

  // Sync the UI language with the trip config (once on load).
  // If the user has manually overridden via the toggle, the
  // i18nextLng localStorage value wins (LanguageDetector).
  useEffect(() => {
    if (config?.language && !localStorage.getItem('i18nextLng')) {
      i18n.changeLanguage(config.language)
    }
  }, [config?.language, i18n])

  if (isLoading) return <PageFallback />
  if (!config) return <SetupWizard />

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route
          element={
            <RequireMember>
              <Layout />
            </RequireMember>
          }
        >
          <Route path="/activites" element={<ActivitiesPage />} />
          <Route
            path="/films"
            element={
              <SimpleCategoryPage
                category="film"
                title="Films & séries"
                emptyMessage="Aucun film proposé pour le moment. Ajoutes-en un !"
              />
            }
          />
          <Route
            path="/cuisine"
            element={<SimpleCategoryPage category="dish" title="Cuisine maison" />}
          />
          <Route
            path="/restaurants"
            element={
              <SimpleCategoryPage
                category="restaurant"
                title="Restaurants"
                emptyMessage="Aucun restaurant pour le moment. Propose-en un !"
              />
            }
          />
          <Route path="/jeux" element={<GamesPage />} />
          <Route path="/idees" element={<IdeasPage />} />
          <Route path="/ajouter" element={<AddItemPage />} />
          <Route path="/calendrier" element={<SchedulePage />} />
          <Route path="/mon-tableau" element={<DashboardPage />} />
          <Route path="/a-noter" element={<AvoterPage />} />
          <Route path="/carte" element={<MapPage />} />
          <Route path="/analyse" element={<AnalysePage />} />
          <Route path="/item/:id" element={<ItemDetailPage />} />
          <Route path="/groupe/:groupName" element={<CustomGroupPage />} />
        </Route>
        {/* Vue imprimable — hors layout (pas de bottom-nav) */}
        <Route
          path="/calendrier/imprimer"
          element={
            <RequireMember>
              <PrintSchedulePage />
            </RequireMember>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <RoutesInner />
      </BrowserRouter>
    </ToastProvider>
  )
}

export default App
