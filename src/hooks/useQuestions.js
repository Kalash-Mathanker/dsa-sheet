import { useCallback, useEffect, useRef, useState } from "react";
import {
  listQuestions,
  createQuestion,
  updateQuestion,
  reorderQuestions,
  setQuestionRevised,
  deleteQuestion,
  seedQuestions,
  deleteAllQuestions,
  clearQuestionsCache,
} from "../services/questionsApi";
import seed from "../data/seed.json";

/**
 * Manages question fetching, caching refresh, serialized revision updates, and Firestore CRUD actions.
 */
export function useQuestions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const revisionQueueRef = useRef(new Map());

  const refresh = useCallback(async (force = false) => {
    try {
      const data = await listQuestions(force);
      setQuestions(data);
      setError("");
      return data;
    } catch {
      setError("Could not load questions. Check your Firebase config and Firestore rules.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh(false);
  }, [refresh]);

  const saveQuestion = useCallback(async (data, id) => {
    if (id) await updateQuestion(id, data);
    else await createQuestion(data);
    await refresh(true);
  }, [refresh]);

  /**
   * Saves a topic's ordered list of question IDs (`order = 1..N`) in Firestore batches.
   */
  const saveTopicOrder = useCallback(async (orderedIds) => {
    if (!Array.isArray(orderedIds) || !orderedIds.length) return;
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
    const updates = orderedIds.map((id, idx) => ({ id, order: idx + 1 }));

    setQuestions((prev) =>
      prev.map((q) => (orderMap.has(q.id) ? { ...q, order: orderMap.get(q.id) } : q))
    );

    try {
      await reorderQuestions(updates);
    } catch (err) {
      await refresh(true);
      throw err;
    }
  }, [refresh]);

  const removeQuestion = useCallback(async (id) => {
    await deleteQuestion(id);
    await refresh(true);
  }, [refresh]);

  const importSeed = useCallback(async () => {
    await seedQuestions(seed);
    await refresh(true);
    return seed.length;
  }, [refresh]);

  const clearAllQuestions = useCallback(async () => {
    const removed = await deleteAllQuestions();
    await refresh(true);
    return removed;
  }, [refresh]);

  const clearCacheAndRefresh = useCallback(async () => {
    clearQuestionsCache();
    return await refresh(true);
  }, [refresh]);

  /**
   * Optimistically sets revised status on completed swipe and serializes Firestore writes
   * per question ID so rapid swiping cannot produce duplicate or out-of-order writes.
   */
  const markRevised = useCallback(async (id, revised, { canPersist = true } = {}) => {
    const next = Boolean(revised);
    let prevValue = false;
    let found = false;

    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        found = true;
        prevValue = Boolean(q.revised);
        return { ...q, revised: next };
      })
    );

    if (!found || !canPersist) {
      return { ok: true, persisted: false };
    }

    const queue = revisionQueueRef.current;
    const prior = queue.get(id) || Promise.resolve();
    const task = prior
      .catch(() => {})
      .then(async () => {
        await setQuestionRevised(id, next);
      });
    queue.set(id, task);

    try {
      await task;
      if (queue.get(id) === task) queue.delete(id);
      return { ok: true, persisted: true };
    } catch (err) {
      if (queue.get(id) === task) queue.delete(id);
      setQuestions((prev) =>
        prev.map((q) => (q.id === id ? { ...q, revised: prevValue } : q))
      );
      return { ok: false, persisted: false, error: err };
    }
  }, []);

  return {
    questions,
    loading,
    error,
    refresh,
    saveQuestion,
    saveTopicOrder,
    markRevised,
    removeQuestion,
    importSeed,
    clearAllQuestions,
    clearCacheAndRefresh,
  };
}
