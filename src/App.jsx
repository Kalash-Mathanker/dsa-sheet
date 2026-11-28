import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TOPIC_STORAGE_KEY, TOPICS } from "./constants/topics";
import { compareByLearningPath, DIFFICULTY_RANK } from "./constants/questions";
import { useAdmin } from "./hooks/useAdmin";
import { useQuestions } from "./hooks/useQuestions";
import { useSettings } from "./hooks/useSettings";
import Header from "./components/Header";
import TopicBar from "./components/TopicBar";
import TopicHero from "./components/TopicHero";
import FilterBar from "./components/FilterBar";
import QuestionList from "./components/QuestionList";
import QuestionDeck from "./components/QuestionDeck";
import QuestionForm from "./components/QuestionForm";
import SettingsPage from "./components/SettingsPage";
import Footer from "./components/Footer";

const SORT_STORAGE_KEY = "dsa-sheet-sort";

export default function App() {
  const { user, isAdmin, login, logout } = useAdmin();
  const {
    questions,
    loading,
    error,
    saveQuestion,
    saveTopicOrder,
    markRevised,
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
  const [sortMode, setSortMode] = useState(() => {
    try {
      const saved = localStorage.getItem(SORT_STORAGE_KEY);
      if (saved === "path" || saved === "difficulty") return saved;
    } catch {}
    return "path";
  });
  const [filter, setFilter] = useState({ q: "", d: "", t: "" });
  const [curId, setCurId] = useState(null);
  const [form, setForm] = useState(null); // null | "new" | question
  const closingDeckRef = useRef(false);

  useEffect(() => {
    if (!activeTopic) return;
    try {
      localStorage.setItem(TOPIC_STORAGE_KEY, activeTopic);
    } catch {}
  }, [activeTopic]);

  useEffect(() => {
    try {
      localStorage.setItem(SORT_STORAGE_KEY, sortMode);
    } catch {}
  }, [sortMode]);

  useEffect(() => {
    const baseUrl = window.location.pathname + window.location.search;
    if (window.location.hash === "#settings" && !window.history.state?.dsaPage) {
      window.history.replaceState({ dsaHome: true }, "", baseUrl);
      window.history.pushState({ dsaPage: "settings" }, "", baseUrl + "#settings");
    }

    const onPopState = (e) => {
      const st = e.state;
      if (closingDeckRef.current) {
        closingDeckRef.current = false;
        setCurId(null);
        return;
      }
      if (window.location.hash === "#settings" || st?.dsaPage === "settings") {
        setPage("settings");
        setCurId(null);
        return;
      }
      setPage("sheet");
      if (!st?.dsaDeck) {
        setCurId(null);
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((nextPage) => {
    const baseUrl = window.location.pathname + window.location.search;
    setCurId(null);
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
      .sort((a, b) =>
        sortMode === "path"
          ? compareByLearningPath(a, b)
          : DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] || a.title.localeCompare(b.title)
      );
  }, [topicItems, filter, sortMode]);

  const curIdx = items.findIndex((q) => q.id === curId);

  const getNextOrder = useCallback(
    (topicName) => {
      let maxOrder = 0;
      for (const q of questions) {
        if (q.topic === topicName && typeof q.order === "number" && Number.isFinite(q.order)) {
          if (q.order > maxOrder) maxOrder = q.order;
        }
      }
      return maxOrder > 0
        ? Math.floor(maxOrder) + 1
        : questions.filter((q) => q.topic === topicName).length + 1;
    },
    [questions]
  );

  const openDeck = useCallback((id) => {
    closingDeckRef.current = false;
    setCurId(id);
    const baseUrl = window.location.pathname + window.location.search;
    if (!window.history.state?.dsaDeck) {
      window.history.pushState({ dsaHome: true, dsaDeck: true }, "", baseUrl);
    }
  }, []);

  const closeDeck = useCallback(() => {
    setCurId(null);
    if (window.history.state?.dsaDeck) {
      closingDeckRef.current = true;
      window.history.back();
    }
  }, []);

  const stepDeck = useCallback(
    (delta) => {
      setCurId((prevId) => {
        const idx = items.findIndex((q) => q.id === prevId);
        if (idx < 0) return prevId;
        const next = items[idx + delta];
        return next ? next.id : prevId;
      });
    },
    [items]
  );

  const handleMarkRevised = useCallback(
    (id, revised) => markRevised(id, revised, { canPersist: isAdmin }),
    [markRevised, isAdmin]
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
          onReset={() => {
            resetSettings();
            setSortMode("path");
          }}
          onBack={() => navigate("sheet")}
          sortMode={sortMode}
          onChangeSortMode={setSortMode}
          questions={questions}
          activeTopic={activeTopic}
          onSaveTopicOrder={saveTopicOrder}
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
                  onSelect={openDeck}
                />
              </main>
            )
          )}

          <Footer showAdminLogin={!user} onLogin={login} />
        </>
      )}

      <QuestionDeck
        items={items}
        curIdx={curIdx}
        onClose={closeDeck}
        onStep={stepDeck}
        onMarkRevised={handleMarkRevised}
        canPersistRevision={isAdmin}
        isAdmin={isAdmin}
        modalOpen={Boolean(form)}
        onEdit={(q) => setForm(q)}
        onDelete={handleDelete}
      />

      {form && (
        <QuestionForm
          initial={form === "new" ? null : form}
          defaultTopic={activeTopic}
          getNextOrder={getNextOrder}
          onSave={handleSave}
          onCancel={() => setForm(null)}
        />
      )}
    </div>
  );
}
