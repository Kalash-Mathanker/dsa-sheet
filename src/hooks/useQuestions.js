import { useCallback, useEffect, useState } from "react";
import {
  listQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  seedQuestions,
  deleteAllQuestions,
  clearQuestionsCache,
} from "../services/questionsApi";
import seed from "../data/seed.json";

/**
 * Manages question fetching, caching refresh, and Firestore CRUD actions.
 */
export function useQuestions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return {
    questions,
    loading,
    error,
    refresh,
    saveQuestion,
    removeQuestion,
    importSeed,
    clearAllQuestions,
    clearCacheAndRefresh,
  };
}
