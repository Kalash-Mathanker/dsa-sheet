import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TOPIC_STORAGE_KEY, TOPICS } from "./constants/topics";
import { DIFFICULTY_RANK } from "./constants/questions";
import { BTN, BTN_PRIMARY } from "./constants/ui";
import { useAdmin } from "./hooks/useAdmin";
import { useQuestions } from "./hooks/useQuestions";
import { useSettings } from "./hooks/useSettings";
import Header from "./components/Header";
import TopicBar from "./components/TopicBar";
import TopicHero from "./components/TopicHero";
import FilterBar from "./components/FilterBar";
import QuestionList from "./components/QuestionList";
import QuestionDrawer from "./components/QuestionDrawer";
import QuestionForm from "./components/QuestionForm";
import SettingsPage from "./components/SettingsPage";
import Footer from "./components/Footer";

export default function App() {
  const { user, isAdmin, login, logout } = useAdmin();
  const {
    questions,
    loading,
    error,
    saveQuestion,
    removeQuestion,
    importSeed,
    clearAllQuestions,
    clearCacheAndRefresh,
  } = useQuestions();
  const { settings, applyPreset, updateSetting, resetSettings } = useSettings();

  const [page, setPage] = useState(() =>
    window.location.hash === "#settings" ? "settings" : "sheet"
  );
  const [activeTopic, setActiveTopic] = useState(() => {
    try {
      const saved = localStorage.getItem(TOPIC_STORAGE_KEY);
      if (saved && TOPICS.includes(saved)) return saved;
    } catch {}
    return null;
  });
  const [filter, setFilter] = useState({ q: "", d: "", t: "" });
  const [curId, setCurId] = useState(null);
  const [form, setForm] = useState(null); // null | "new" | question
  const [exitPrompt, setExitPrompt] = useState(false);
  const allowExitRef = useRef(false);

  useEffect(() => {
    if (!activeTopic) return;
    try {
      localStorage.setItem(TOPIC_STORAGE_KEY, activeTopic);
    } catch {}
  }, [activeTopic]);

  useEffect(() => {
    const baseUrl = window.location.pathname + window.location.search;
    if (!window.history.state?.dsaGuard && !window.history.state?.dsaHome && !window.history.state?.dsaPage) {
      const startedInSettings = window.location.hash === "#settings";
      window.history.replaceState({ dsaGuard: true }, "", baseUrl);
      window.history.pushState({ dsaHome: true }, "", baseUrl);
      if (startedInSettings) {
        window.history.pushState({ dsaPage: "settings" }, "", baseUrl + "#settings");
      }
    }

    const onPopState = (e) => {
      if (allowExitRef.current) return;
      const st = e.state;
      if (window.location.hash === "#settings" || st?.dsaPage === "settings") {
        setPage("settings");
        setCurId(null);
        setExitPrompt(false);
        return;
      }
      setPage("sheet");
      if (st?.drawer) {
        setCurId(st.drawer);
        setExitPrompt(false);
        return;
      }
      setCurId(null);
      if (st?.dsaGuard) {
        window.history.pushState({ dsaHome: true }, "", baseUrl);
        setExitPrompt(true);
      } else {
        setExitPrompt(false);
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((nextPage) => {
    const baseUrl = window.location.pathname + window.location.search;
    setCurId(null);
    setExitPrompt(false);
    if (nextPage === "settings") {
      setPage("settings");
      if (window.location.hash !== "#settings") {
        window.history.pushState({ dsaPage: "settings" }, "", baseUrl + "#settings");
      }
      return;
    }
    setPage("sheet");
    if (window.history.state?.dsaPage === "settings") {
      window.history.back();
    } else if (window.location.hash === "#settings") {
      window.history.pushState({ dsaHome: true }, "", baseUrl);
    }
  }, []);

  useEffect(() => {
    if (!loading && !activeTopic) {
      setActiveTopic(TOPICS.find((t) => questions.some((q) => q.topic === t)) || TOPICS[0]);
    }
  }, [loading, activeTopic, questions]);

  const countsByTopic = useMemo(() => {
    const map = {};
    for (const q of questions) map[q.topic] = (map[q.topic] || 0) + 1;
    return map;
  }, [questions]);

  const topicItems = useMemo(
    () => (activeTopic ? questions.filter((q) => q.topic === activeTopic) : []),
    [questions, activeTopic]
  );

  const tags = useMemo(
    () => [...new Set(topicItems.flatMap((q) => q.tags || []))].sort(),
    [topicItems]
  );

  const items = useMemo(() => {
    const search = filter.q.trim().toLowerCase();
    return topicItems
      .filter((q) =>
        (!search ||
          q.title.toLowerCase().includes(search) ||
          (q.crux || "").toLowerCase().includes(search) ||
          (q.tags || []).join(" ").toLowerCase().includes(search)) &&
        (!filter.d || q.difficulty === filter.d) &&
        (!filter.t || (q.tags || []).includes(filter.t))
      )
      .sort((a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] || a.title.localeCompare(b.title));
  }, [topicItems, filter]);

  const curIdx = items.findIndex((q) => q.id === curId);
  const cur = curIdx >= 0 ? items[curIdx] : null;
  const prevTitle = curIdx > 0 ? items[curIdx - 1].title : null;
  const nextTitle = curIdx >= 0 && curIdx < items.length - 1 ? items[curIdx + 1].title : null;

  const openDrawer = useCallback((id) => {
    setCurId(id);
    const baseUrl = window.location.pathname + window.location.search;
    window.history.pushState({ dsaHome: true, drawer: id }, "", baseUrl);
  }, []);

  const closeDrawer = useCallback(() => {
    setCurId(null);
    if (window.history.state?.drawer) {
      window.history.back();
    }
  }, []);

  const stepDrawer = useCallback(
    (delta) => {
      if (curIdx < 0) return;
      const next = items[curIdx + delta];
      if (!next) return;
      setCurId(next.id);
      if (window.history.state?.drawer) {
        const baseUrl = window.location.pathname + window.location.search;
        window.history.replaceState({ dsaHome: true, drawer: next.id }, "", baseUrl);
      }
    },
    [curIdx, items]
  );

  const selectTopic = (topic) => {
    setActiveTopic(topic);
    setFilter({ q: "", d: "", t: "" });
    setCurId(null);
  };

  const handleSave = async (data, id) => {
    await saveQuestion(data, id);
    setForm(null);
    if (data.topic) setActiveTopic(data.topic);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this question?")) return;
    try {
      await removeQuestion(id);
      setCurId(null);
    } catch {
      alert("Could not delete. Make sure you are signed in as the admin.");
    }
  };

  const handleImportSeed = async () => {
    try {
      await importSeed();
    } catch {
      alert("Import failed. Check that your Firestore rules allow your admin email.");
    }
  };

  const handleClearAllCache = async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      if ("caches" in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }
    } catch {}
    resetSettings();
    setActiveTopic(TOPICS[0]);
    setFilter({ q: "", d: "", t: "" });
    setCurId(null);
    await clearCacheAndRefresh();
  };

  const confirmExit = () => {
    allowExitRef.current = true;
    setExitPrompt(false);
    window.history.go(-2);
  };

  const isSettings = page === "settings";

  return (
    <div className="mx-auto max-w-[980px] px-4 pt-3 pb-14 sm:px-5 sm:pt-7 sm:pb-[72px]">
      <Header
        user={user}
        isAdmin={isAdmin}
        hasQuestions={questions.length > 0}
        isSettings={isSettings}
        onOpenSettings={() => navigate(isSettings ? "sheet" : "settings")}
        onAdd={() => setForm("new")}
        onImportSeed={handleImportSeed}
        onLogout={logout}
      />

      {isSettings ? (
        <SettingsPage
          settings={settings}
          onApplyPreset={applyPreset}
          onUpdate={updateSetting}
          onReset={resetSettings}
          onBack={() => navigate("sheet")}
          onClearQuestionsCache={clearCacheAndRefresh}
          onClearAllCache={handleClearAllCache}
          isAdmin={isAdmin}
          questionCount={questions.length}
          onSeed={importSeed}
          onDeleteAll={clearAllQuestions}
        />
      ) : (
        <>
          {user && !isAdmin && (
            <p className="mt-0 mb-3 text-xs text-muted">
              Signed in as {user.email}, which is not the admin account.
            </p>
          )}

          {error && <p className="mt-2 mb-0 text-sm text-hard">{error}</p>}

          {loading ? (
            <p className="m-0 rounded-xl border border-dashed border-line bg-surface px-5 py-7 text-center text-sm text-muted">
              Loading questions…
            </p>
          ) : (
            activeTopic && (
              <main className="grid min-w-0 grid-cols-1 gap-2.5 sm:gap-3.5">
                <div className="flex min-w-0 items-stretch gap-2 sm:gap-2.5">
                  <TopicHero
                    topic={activeTopic}
                    count={topicItems.length}
                    className="min-w-0 flex-1"
                  />
                  <TopicBar
                    activeTopic={activeTopic}
                    countsByTopic={countsByTopic}
                    onSelect={selectTopic}
                  />
                </div>

                {topicItems.length > 0 && (
                  <FilterBar filter={filter} tags={tags} onChange={setFilter} />
                )}

                <QuestionList
                  items={items}
                  totalInTopic={topicItems.length}
                  activeTopic={activeTopic}
                  onSelect={openDrawer}
                />
              </main>
            )
          )}

          <Footer showAdminLogin={!user} onLogin={login} />
        </>
      )}

      <QuestionDrawer
        q={cur}
        onClose={closeDrawer}
        prevTitle={prevTitle}
        nextTitle={nextTitle}
        onPrev={() => stepDrawer(-1)}
        onNext={() => stepDrawer(1)}
        isAdmin={isAdmin}
        onEdit={(q) => setForm(q)}
        onDelete={handleDelete}
      />

      {form && (
        <QuestionForm
          initial={form === "new" ? null : form}
          defaultTopic={activeTopic}
          onSave={handleSave}
          onCancel={() => setForm(null)}
        />
      )}

      {exitPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-title"
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-5"
          onClick={() => setExitPrompt(false)}
        >
          <div
            className="grid w-full max-w-[320px] gap-4 rounded-2xl border border-line bg-surface p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 id="exit-title" className="m-0 text-base font-semibold">
                Exit DSA Sheet?
              </h2>
              <p className="mt-1 mb-0 text-sm text-muted">
                You are at the home screen. Do you want to leave?
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className={BTN} onClick={confirmExit}>
                Exit
              </button>
              <button type="button" className={BTN_PRIMARY} onClick={() => setExitPrompt(false)}>
                Stay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
